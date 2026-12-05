import {useLanguage as useCopyLanguage} from '../i18n/LanguageContext';
import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
  TextInput, ActivityIndicator,
} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import Icon from '../components/ui/Icon';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { color, font } from '../theme/tokens';
import { useHaptics } from '../hooks/useHaptics';
import { listGroups, createGroup, joinByCode, type GroupSummary } from '../api/groups';
import type { MainStackParamList } from '../navigation/navigationTypes';
import {groupCurrencyUpdateCopy,isGroupCurrencyUnavailable} from '../utils/groupCurrency';

type Nav = StackNavigationProp<MainStackParamList>;

export default function GroupsListScreen() {
 const {phrase:localizeCopy,language}=useCopyLanguage();
  const navigation = useNavigation<Nav>();
  const haptics = useHaptics();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [currencyError,setCurrencyError]=useState(false);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setCurrencyError(false);
    try {
      const r = await listGroups();
      setGroups(r.groups);
    } catch (error) {
      setCurrencyError(isGroupCurrencyUnavailable(error));
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const g = await createGroup(name.trim());
      haptics.success();
      setName(''); setShowCreate(false);
      navigation.navigate('GroupDetail', { groupId: g.id });
    } catch {
      haptics.error();
      Alert.alert(localizeCopy('Could not create group'), localizeCopy('Check your connection and try again.'));
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async () => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    try {
      const r = await joinByCode(c);
      haptics.success();
      setCode(''); setShowJoin(false);
      navigation.navigate('GroupDetail', { groupId: r.groupId });
    } catch {
      haptics.error();
      Alert.alert(localizeCopy('Could not join'), localizeCopy('Check the code and try again'));
    }
  };

  return (
    <ScreenShell edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Go back")} onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>{localizeCopy("Shared expenses")}</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.actions}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => { haptics.light(); setShowCreate((v) => !v); setShowJoin(false); }}
          >
            <Icon name="plus" size={20} color={color.forest} />
            <Text style={styles.actionLabel}>{localizeCopy("Create group")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => { haptics.light(); setShowJoin((v) => !v); setShowCreate(false); }}
          >
            <Icon name="user" size={20} color={color.gold} />
            <Text style={styles.actionLabel}>{localizeCopy("Join by code")}</Text>
          </TouchableOpacity>
        </View>

        {showCreate && (
          <View style={styles.inlineForm}>
            <Text style={styles.inputLabel}>{localizeCopy("Group name")}</Text>
            <TextInput
              style={styles.input}
              accessibilityLabel={localizeCopy("Group name")}
              placeholder={localizeCopy("Trip to Goa")}
              placeholderTextColor={color.inkFaint}
              value={name}
              onChangeText={setName}
              autoFocus
            />
            <Button onPress={handleCreate} loading={creating} fullWidth>{localizeCopy("Create")}</Button>
          </View>
        )}

        {showJoin && (
          <View style={styles.inlineForm}>
            <Text style={styles.inputLabel}>{localizeCopy("Invite code")}</Text>
            <TextInput
              style={[styles.input, { letterSpacing: 4, fontFamily: font.bodyBold, textAlign: 'center' }]}
              accessibilityLabel={localizeCopy("Invite code")}
              placeholder="XXXXXXXX"
              placeholderTextColor={color.inkFaint}
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase().slice(0, 8))}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              autoFocus
            />
            <Button onPress={handleJoin} fullWidth>{localizeCopy("Join")}</Button>
          </View>
        )}

        {loading ? (
          <ActivityIndicator color={color.forest} style={{ marginTop: 40 }} />
        ) : loadError ? (
          <EmptyState emoji="📡" title={currencyError?groupCurrencyUpdateCopy(language):localizeCopy("Could not load groups.")} subtitle={localizeCopy("Check your connection and try again.")} actionLabel={localizeCopy("Retry")} onAction={() => void load()} />
        ) : groups.length === 0 ? (
          <View style={{ marginTop: 40 }}>
            <EmptyState
              emoji="👥"
              title={localizeCopy("No groups yet")}
              subtitle={localizeCopy("Create a group for trips, roommates, or splits with friends.")}
            />
          </View>
        ) : (
          groups.map((g) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={g.id}
              style={styles.groupCard}
              activeOpacity={0.85}
              onPress={() => { haptics.light(); navigation.navigate('GroupDetail', { groupId: g.id }); }}
            >
              <View style={styles.groupIcon}>
                <Text style={styles.groupEmoji}>{g.emoji ?? '👥'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.groupName}>{g.name}</Text>
                <Text style={styles.groupSub}>
                  {g.memberCount} {localizeCopy(g.memberCount === 1 ? 'member' : 'members')}
                </Text>
              </View>
              <Icon name="chevron-right" size={18} color={color.inkFaint} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: color.line,
  },
  title: { fontSize: 17, fontFamily: font.displayBold, color: color.ink },
  scroll: { padding: 20, paddingBottom: 40 },
  actions: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  actionCard: {
    flex: 1, padding: 16, borderRadius: 12,
    backgroundColor: color.card, borderWidth: 1, borderColor: color.line,
    alignItems: 'center', gap: 6,
  },
  actionLabel: { fontSize: 13, fontFamily: font.bodySemi, color: color.ink },
  inlineForm: {
    backgroundColor: color.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: color.line, marginBottom: 16, gap: 8,
  },
  inputLabel: { fontSize: 12, color: color.inkSoft, fontFamily: font.bodySemi },
  input: {
    backgroundColor: color.cream2, borderRadius: 10, borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: color.ink, marginBottom: 8,
  },
  groupCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 12,
    backgroundColor: color.card, borderWidth: 1, borderColor: color.line,
    marginBottom: 10,
  },
  groupIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.cream2,
  },
  groupEmoji: { fontSize: 22 },
  groupName: { fontSize: 15, fontFamily: font.bodySemi, color: color.ink },
  groupSub: { fontSize: 12, color: color.inkSoft, marginTop: 2 },
});
