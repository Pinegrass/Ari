import { getReviewCopy } from '../i18n/reviewIntelligenceCopy';

import { useLanguage } from '../i18n/LanguageContext';
import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  StyleSheet,
} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import { useData } from '../context/DataContext';
import ChatBubble from '../components/ChatBubble';
import Icon from '../components/ui/Icon';
import { font } from '../theme/tokens';
import { useColors } from '../context/ThemeContext';
import type { Palette } from '../theme/palettes';
import { useHaptics } from '../hooks/useHaptics';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { MainStackParamList, TabParamList } from '../navigation/navigationTypes';
import { ApiError } from '../api/client';
import { submitFeedback } from '../api/feedback';
import { scrubPII } from '../utils/piiFilter';
import { track } from '../lib/analytics';
import { AiPermissionError } from '../lib/aiPermission';
import { requestSessionRevision } from '../lib/requestSession';

const QUICK_PROMPTS = [
  'How much did I spend this month?',
  'Am I saving enough?',
  'Tips to reduce food expenses?',
  'Where can I cut back this month?',
  'Help me create a budget plan',
  'Explain the 50/30/20 rule',
];

function TypingIndicator() {
  const c = useColors();
  const typing = useMemo(() => makeTyping(c), [c]);
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bounce = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: -6, duration: 250, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 250, useNativeDriver: true }),
          Animated.delay(500),
        ])
      );

    const a1 = bounce(dot1, 0);
    const a2 = bounce(dot2, 150);
    const a3 = bounce(dot3, 300);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [dot1, dot2, dot3]);

  return (
    <View style={typing.row}>
      <View style={typing.avatar}><Icon name="bot" size={16} color={c.forest} /></View>
      <View style={typing.bubble}>
        {[dot1, dot2, dot3].map((dot, i) => (
          <Animated.View
            key={i}
            style={[typing.dot, { transform: [{ translateY: dot }] }]}
          />
        ))}
      </View>
    </View>
  );
}

const makeTyping = (c: Palette) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 12, paddingHorizontal: 16, gap: 8 },
  avatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: c.cream2, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: c.line,
  },
  bubble: {
    flexDirection: 'row', gap: 4,
    backgroundColor: c.card, borderRadius: 18, borderBottomLeftRadius: 4,
    paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: c.line, alignItems: 'center',
  },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: c.inkSoft },
});

export default function TomoScreen() {
  const { phrase, language } = useLanguage();
  const { chatHistory, tomoLoading, askTomo, clearChat } = useData();
  const haptics = useHaptics();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const listRef = useRef<FlatList>(null);
  const [input, setInput] = useState('');
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<TabParamList, 'Tomo'>>();
  const lastNudgeId = useRef<string | null>(null);
  const pendingNudge = useRef<{
    id: string;
    trigger: string;
    experimentVariant: string;
  } | null>(null);

  useEffect(() => {
    const params = route.params;
    if (!params?.nudgeId || params.nudgeId === lastNudgeId.current) return;
    lastNudgeId.current = params.nudgeId;
    pendingNudge.current = {
      id: params.nudgeId,
      trigger: params.nudgeTrigger ?? 'unknown',
      experimentVariant: params.experimentVariant ?? 'unknown',
    };
    if (params.prompt) setInput(params.prompt);
    track('nudge_action_started', {
      nudge_id: params.nudgeId,
      trigger: params.nudgeTrigger ?? 'unknown',
      experiment_variant: params.experimentVariant ?? 'unknown',
      action: 'open_tomo',
    });
  }, [route.params]);

  const showQuickPrompts = chatHistory.length <= 1;

  const scrollToBottom = () => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(scrollToBottom, [chatHistory, tomoLoading]);

  const handleSend = async (msg?: string) => {
    const text = (msg ?? input).trim();
    if (!text || tomoLoading) return;
    const revision = requestSessionRevision();
    setInput('');
    haptics.light();
    try {
      // The server enforces a daily quota for free accounts.
      const answered = await askTomo(text);
      if (answered && pendingNudge.current) {
        track('nudge_action_completed', {
          nudge_id: pendingNudge.current.id,
          trigger: pendingNudge.current.trigger,
          experiment_variant: pendingNudge.current.experimentVariant,
          action: 'tomo_message_answered',
        });
        pendingNudge.current = null;
      }
    } catch (err) {
      if (err instanceof AiPermissionError) {
        if (revision === requestSessionRevision()) setInput(previous => previous || text);
        return;
      }
      if (
        err instanceof ApiError &&
        (err.body as { code?: string } | undefined)?.code === 'tomo_free_limit_reached'
      ) {
        haptics.warning();
        Alert.alert(phrase('Daily Tomo limit reached'), phrase('You can ask Tomo again tomorrow.'));
      }
    }
  };

  const reportResponse = (content: string) => {
    Alert.alert(
      phrase('Report this response'),
      phrase('Ari support will receive this response. It may contain financial details.'),
      [
        { text: phrase('Cancel'), style: 'cancel' },
        {
          text: phrase('Send report'),
          onPress: () => {
            void submitFeedback({ message: `[Tomo response report]\n${scrubPII(content).slice(0, 2000)}` })
              .then(() => Alert.alert(phrase('Report sent')))
              .catch(() => Alert.alert(phrase('Could not send the report. Please try again.')));
          },
        },
      ],
    );
  };

  const reviewCopy = getReviewCopy(language);

  return (
    <ScreenShell edges={['top']} backgroundColor={c.cream}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatarBox}><Icon name="bot" size={22} color={c.forest} /></View>
            <View>
              <Text style={styles.headerName}>{phrase("Tomo")}</Text>
              <Text style={styles.headerSub}>{phrase("Your AI Finance Coach")}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => { haptics.light(); clearChat(); }}
            style={styles.clearBtn}
            accessibilityRole="button"
            accessibilityLabel={phrase("Clear chat history")}
          >
            <Text style={styles.clearText}>{phrase("Clear")}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          <Text style={{ color: c.inkSoft, fontSize: 12 }}>{reviewCopy.aiLimit}</Text>
          <TouchableOpacity accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => navigation.navigate('SmartLedger')}>
            <Text style={{ color: c.forest }}>{reviewCopy.reviewCurrent}</Text>
          </TouchableOpacity>
        </View>
        {/* Chat List */}
        <FlatList
          ref={listRef}
          data={chatHistory}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item }) => <ChatBubble message={item} reportLabel={phrase('Report this response')} onReport={() => reportResponse(item.content)} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
          ListFooterComponent={
            <>
              {tomoLoading && <TypingIndicator />}
              {showQuickPrompts && !tomoLoading && (
                <View style={styles.prompts}>
                  <Text style={styles.promptsLabel}>{phrase("Try asking:")}</Text>
                  {QUICK_PROMPTS.map((p) => (
                    <TouchableOpacity
                      key={p}
                      onPress={() => handleSend(phrase(p))}
                      style={styles.promptBtn}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={p}
                    >
                      <Text style={styles.promptText}>{phrase(p)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          }
        />

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={phrase("Ask Tomo anything...")}
            placeholderTextColor={c.inkFaint}
            returnKeyType="send"
            onSubmitEditing={() => handleSend()}
            selectionColor={c.forest}
            multiline
          />
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={!input.trim() || tomoLoading}
            style={[styles.sendBtn, (!input.trim() || tomoLoading) && styles.sendBtnDisabled]}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={phrase("Send message")}
          >
            <Icon name="send" size={18} color={c.cream} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1, borderColor: c.line,
    backgroundColor: c.card,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarBox: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: c.cream2, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: c.line,
  },
  headerName: { fontFamily: font.bodySemi, fontSize: 16, color: c.ink },
  headerSub: { fontFamily: font.body, fontSize: 12, color: c.inkSoft },
  clearBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  clearText: { fontFamily: font.body, fontSize: 14, color: c.inkFaint },
  listContent: { paddingTop: 16, paddingBottom: 16 },
  prompts: { paddingHorizontal: 16, gap: 8, marginTop: 16 },
  promptsLabel: { fontFamily: font.bodySemi, fontSize: 12, color: c.inkFaint, marginBottom: 4 },
  promptBtn: {
    backgroundColor: c.card, borderRadius: 20,
    borderWidth: 1, borderColor: c.line,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  promptText: { fontFamily: font.body, fontSize: 13, color: c.inkSoft },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    paddingHorizontal: 16, paddingVertical: 12,
    borderTopWidth: 1, borderColor: c.line,
    backgroundColor: c.card,
  },
  input: {
    flex: 1, backgroundColor: c.cream2,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    fontFamily: font.body, fontSize: 14, color: c.ink, maxHeight: 100,
    borderWidth: 1, borderColor: c.line,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: c.forest, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: c.line },
});
