
import { useLanguage } from '../i18n/LanguageContext';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
  Switch,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import ScreenShell from '../components/ScreenShell';
import { useAuth } from '../context/AuthContext';
import { color, font } from '../theme/tokens';
import { useHaptics } from '../hooks/useHaptics';
import { useBiometric } from '../hooks/useBiometric';
import { useNotifications } from '../hooks/useNotifications';
import { usePrivacy } from '../context/PrivacyContext';
import { useColors, useThemePreference } from '../context/ThemeContext';
import type { ThemePreference } from '../theme/palettes';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { MainStackParamList } from '../navigation/navigationTypes';
import UpiVpaEditor from '../components/UpiVpaEditor';
import AnimatedEntry from '../components/ui/AnimatedEntry';
import Icon from '../components/ui/Icon';
import type { IconName } from '../components/ui/Icon';
import ExportScreen from './ExportScreen';
import AboutScreen from './AboutScreen';
import ManageCategoriesScreen from './ManageCategoriesScreen';
import HelpSupportScreen from './HelpSupportScreen';
import PrivacyPolicyScreen from './PrivacyPolicyScreen';
import TermsScreen from './TermsScreen';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { submitFeedback } from '../api/feedback';
import { deleteAccount } from '../api/account';
import { supabase } from '../lib/supabase';
import { signInWithGoogle } from '../lib/socialAuth';
import { signInWithApple } from '../lib/appleAuth';
import { requestSessionRevision } from '../lib/requestSession';
import { track } from '../lib/analytics';

import CountryPicker from '../components/CountryPicker';
import LanguageControl from '../components/LanguageControl';
import NotificationPreferences from '../components/NotificationPreferences';
import MeasurementConsent from '../components/MeasurementConsent';
import AiReportConsent from '../components/AiReportConsent';
import { getLocale } from '../utils/locale';

const AGE_LABELS: Record<string, string> = {
  'under-18': 'Under 18', '18-24': '18–24', '25-35': '25–35',
  '36-50': '36–50', '50+': '50+',
  teen: 'Under 18', young: '18–35', adult: '36–50', senior: '50+',
};

/** Derive income bracket labels from the user's country, not hardcoded ₹. */
function getIncomeLabels(country: string | undefined): Record<string, string> {
  const brackets = getLocale(country).incomeBrackets;
  const labels: Record<string, string> = {};
  for (const b of brackets) {
    labels[b.value] = b.label;
  }
  return labels;
}

const GOAL_LABELS: Record<string, string> = {
  save_more: '🏦 Save More', pay_debt: '💳 Pay Off Debt',
  invest: '📈 Invest', build_emergency: '🛡️ Emergency Fund',
  buy_home: '🏠 Buy a Home', track: '📊 Just Track',
};

interface MenuItem {
  icon: IconName;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  destructive?: boolean;
}

type SubScreen = 'main' | 'export' | 'about' | 'categories' | 'upi' | 'help' | 'privacy' | 'terms';

/** "20:00" → "8:00 PM" — short, locale-friendly format for the row subtitle. */
function formatTime12h(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? 'AM' : 'PM';
  return `${h12}:${String(minute).padStart(2, '0')} ${ampm}`;
}

export default function SettingsScreen() {
 const {phrase:localizeCopy}=useLanguage();
  const { phrase, language } = useLanguage();
  const { user, logout, updateProfile } = useAuth();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const { isAvailable: biometricAvailable, isEnabled: biometricEnabled, toggleBiometric } = useBiometric();
  const {
    isEnabled: notificationsEnabled,
    toggleNotifications,
    reminderHour,
    reminderMinute,
    setReminderTime,
  } = useNotifications();
  const { isPrivate, togglePrivate } = usePrivacy();
  const { preference: themePref, setPreference: setThemePref, darkEnabled } = useThemePreference();
  // Sprint 3 groundwork: Settings is the proof screen that sources its base
  // surfaces from the theme (useColors) rather than the static token import.
  // While DARK_ENABLED is false this resolves to the light palette, so there's
  // no visual change — the wiring is what ships. Other tab screens: Sprint 4.
  const c = useColors();
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  const [subScreen, setSubScreen] = useState<SubScreen>('main');
  useFocusEffect(useCallback(() => {
    if (subScreen === 'main') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setSubScreen('main');
      return true;
    });
    return () => listener.remove();
  }, [subScreen]));

  // Profile editor — the backend already supports PATCH /auth/me; expose it
  // here so every account can correct its display name without re-registering.
  const [profileVisible, setProfileVisible] = useState(false);
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profileLoading, setProfileLoading] = useState(false);

  // Feedback state
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const feedbackBusy = useRef(false);

  // Reminder time picker state — Android shows a one-shot dialog, iOS keeps
  // the picker mounted and edits in-place, so we drive both with one flag.
  const [timePickerVisible, setTimePickerVisible] = useState(false);

  // Delete Account state
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  const handleCountryChange = async (country: string) => {
    if (country === user?.country) return;
    haptics.light();
    try {
      // Backend also syncs currency to the new locale; the returned user
      // lands in context, so every useLocale() consumer re-renders.
      await updateProfile({ country });
      track('country_changed', { country });
      haptics.success();
    } catch {
      haptics.error();
      Alert.alert(phrase("Could not update country"), phrase("Check your connection and try again."));
    }
  };

  const handleOpenProfile = () => {
    haptics.light();
    setProfileName(user?.name ?? '');
    setProfileVisible(true);
  };

  const handleSaveProfile = async () => {
    const name = profileName.trim();
    if (!name) {
      Alert.alert(phrase("Name required"), phrase("Enter the name you want Ari to use."));
      return;
    }
    setProfileLoading(true);
    try {
      await updateProfile({ name });
      haptics.success();
      setProfileVisible(false);
    } catch {
      haptics.error();
      Alert.alert(phrase("Could not update profile"), phrase("Check your connection and try again."));
    } finally {
      setProfileLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(phrase("Sign Out"), phrase("Are you sure you want to sign out?"), [
      { text: phrase("Cancel"), style: 'cancel' },
      {
        text: phrase("Sign Out"),
        style: 'destructive',
        onPress: async () => {
          haptics.medium();
          await logout();
        },
      },
    ]);
  };

  const handleNotifications = async () => {
    haptics.light();
    await toggleNotifications();
  };

  const handleOpenTimePicker = () => {
    haptics.light();
    setTimePickerVisible(true);
  };

  /**
   * DateTimePicker quirk: on Android the picker fires once and dismisses
   * itself; on iOS it stays open and fires on every change. We dismiss
   * on Android and accept the value either way.
   */
  const handleTimeChange = async (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setTimePickerVisible(false);
    if (event.type === 'dismissed' || !date) return;
    await setReminderTime(date.getHours(), date.getMinutes());
  };

  const handleBiometric = async () => {
    haptics.light();
    await toggleBiometric();
  };

  const handlePrivacy = () => {
    haptics.light();
    setSubScreen('privacy');
  };

  const handleTerms = () => {
    haptics.light();
    setSubScreen('terms');
  };

  const handleHelp = () => {
    haptics.light();
    setSubScreen('help');
  };

  const handleRate = () => {
    haptics.light();
    Alert.alert(
      phrase("Rate Ari"),
      phrase("Enjoying Ari? Your rating helps us grow and build more features!"),
      [
        { text: phrase("Maybe Later"), style: 'cancel' },
        {
          text: phrase("Rate Now"),
          onPress: () => {
            if (Platform.OS === 'ios') {
              Alert.alert(phrase('Store listing unavailable'), phrase('The iPhone store listing is not available from Ari yet.'));
              return;
            }
            const storeUrl = 'https://play.google.com/store/apps/details?id=com.pinegrass.ari';
            Linking.openURL(storeUrl).catch(() => Alert.alert(phrase('Could not open store'), phrase('Check your connection and try again.')));
          },
        },
      ]
    );
  };

  // ── Feedback ──────────────────────────────────────────────────────

  const handleOpenFeedback = () => {
    haptics.light();
    setFeedbackMessage('');
    setFeedbackRating(0);
    setFeedbackVisible(true);
  };

  const handleSubmitFeedback = async () => {
    if (feedbackBusy.current) return;
    if (!feedbackMessage.trim()) {
      Alert.alert(phrase("Oops"), phrase("Please write your feedback before submitting."));
      return;
    }
    feedbackBusy.current = true;
    setFeedbackLoading(true);
    try {
      await submitFeedback({
        message: feedbackMessage.trim(),
        rating: feedbackRating > 0 ? feedbackRating : undefined,
      });
      haptics.success();
      setFeedbackVisible(false);
      Alert.alert(phrase("Thank You! 💚"), phrase("Your feedback helps us make Ari better for everyone."));
    } catch {
      Alert.alert(phrase("Error"), phrase("Could not submit feedback. Please try again."));
    } finally {
      feedbackBusy.current = false;
      setFeedbackLoading(false);
    }
  };

  const deleteBusy = useRef(false);
  const [deleteProviders, setDeleteProviders] = useState<string[]>([]);
  const [providerLoadError, setProviderLoadError] = useState(false);
  const [providerLoadAttempt, setProviderLoadAttempt] = useState(0);
  useEffect(() => {
    if (!deleteVisible || !user?.id) return;
    let active = true;
    setDeleteProviders([]);
    setProviderLoadError(false);
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error || data.user?.id !== user.id) { setProviderLoadError(true); return; }
      setDeleteProviders((data.user.identities ?? []).map(identity => identity.provider));
    }).catch(() => { if (active) setProviderLoadError(true); });
    return () => { active = false; };
  }, [deleteVisible, user?.id, providerLoadAttempt]);

  // ── Delete Account ────────────────────────────────────────────────

  const handleOpenDeleteAccount = () => {
    haptics.medium();
    Alert.alert(
      phrase("Delete Account"),
      phrase("This will permanently delete your account and all your financial data. This action cannot be undone."),
      [
        { text: phrase("Cancel"), style: 'cancel' },
        {
          text: phrase("Continue"),
          style: 'destructive',
          onPress: () => {
            setDeletePassword('');
            setShowDeletePassword(false);
            setDeleteVisible(true);
          },
        },
      ]
    );
  };

  const handleConfirmDelete = async (provider?: 'google' | 'apple') => {
    const revision = requestSessionRevision();
    if (!provider && !deletePassword.trim()) {
      Alert.alert(language === 'hi' ? 'पासवर्ड आवश्यक है' : 'Password required', language === 'hi' ? 'पुष्टि के लिए अपना पासवर्ड दर्ज करें।' : 'Please enter your password to confirm.');
      return;
    }
    if (deleteBusy.current || !user?.id) return;
    deleteBusy.current = true;
    setDeleteLoading(true);
    try {
      let confirmation: string | { reauthToken: string } = deletePassword;
      if (provider) {
        if (!deleteProviders.includes(provider)) throw new Error('Provider is not linked');
        const result = provider === 'google' ? await signInWithGoogle(user.id) : await signInWithApple(user.id);
        if (result.cancelled) return;
        if (!result.ok || !result.reauthToken) throw new Error('Reauthentication failed');
        if (requestSessionRevision() !== revision) return;
        confirmation = { reauthToken: result.reauthToken };
      }
      const deletion = await deleteAccount(confirmation);
      if (requestSessionRevision() !== revision) return;
      // DPDPA audit-trail event — fires after server confirms delete but
      // BEFORE logout() so the user_id is still in the analytics context.
      // This is the single trust signal the App Store reviewer will ask
      // for to verify the data-deletion endpoint is real.
      track('account_deleted', { source: 'settings' });
      haptics.medium();
      setDeleteVisible(false);
      const deletedMessage = deletion.localDataCleanupComplete
        ? phrase('Your account has been permanently deleted. We are sorry to see you go.')
        : phrase('Your server account was deleted, but some local financial data could not be cleared. Please contact support. Data belonging to other accounts was preserved.');
      // Logout invalidates the local session synchronously; storage cleanup is
      // bounded separately. A cleanup problem cannot undo confirmed deletion.
      await logout().catch(() => {});
      Alert.alert(phrase('Account Deleted'), `${deletedMessage}\n\n${phrase('If you used Sign in with Apple for Ari, remove Ari from Sign in with Apple in your Apple Account settings. Your Ari account is already deleted.')}`, [
        { text: phrase('Done'), style: 'cancel' },
        { text: phrase('Open Apple guide'), onPress: () => {
          void Linking.openURL('https://support.apple.com/102571').catch(() => {
            Alert.alert(phrase('Open Apple guide'), 'https://support.apple.com/102571');
          });
        } },
      ]);
    } catch {
      if (requestSessionRevision() !== revision) return;
      Alert.alert(language === 'hi' ? 'हटाने की पुष्टि नहीं हुई' : 'Deletion not confirmed', language === 'hi' ? 'खाता हटने की पुष्टि नहीं हो सकी। दोबारा कोशिश करने से पहले अपना कनेक्शन और खाते की स्थिति जाँचें।' : 'Account deletion could not be confirmed. Check your connection and account status before trying again.');
    } finally {
      deleteBusy.current = false;
      setDeleteLoading(false);
    }
  };

  if (subScreen === 'export') {
    return <ExportScreen onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'about') {
    return <AboutScreen onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'categories') {
    return <ManageCategoriesScreen onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'upi') {
    return <UpiVpaEditor onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'help') {
    return <HelpSupportScreen onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'privacy') {
    return <PrivacyPolicyScreen onBack={() => setSubScreen('main')} />;
  }

  if (subScreen === 'terms') {
    return <TermsScreen onBack={() => setSubScreen('main')} />;
  }

  const menuItems: MenuItem[] = [
    {
      icon: 'gift',
      label: 'Invite Friends',
      subtitle: 'Grow your circle and track accepted invites',
      onPress: () => { haptics.light(); navigation.navigate('InviteFriends'); },
    },
    {
      icon: 'refresh-cw',
      label: 'Recurring Payments',
      subtitle: 'Pause, edit or stop repeating entries',
      onPress: () => { haptics.light(); navigation.navigate('RecurringPayments'); },
    },
    {
      icon: 'send',
      label: user?.upiVpa ? `UPI: ${user.upiVpa}` : 'Set UPI VPA',
      subtitle: 'Receive shared-expense settlements via UPI',
      onPress: () => { haptics.light(); setSubScreen('upi'); },
    },
    ...(user?.country === 'IN' && (user.tier ?? 'free') !== 'free' ? [{
      icon: 'wallet',
      label: 'Link bank account',
      subtitle: 'Auto-import bank transactions via Setu',
      onPress: () => { haptics.light(); navigation.navigate('LinkBank'); },
    } as MenuItem] : []),
    {
      icon: 'user',
      label: 'Shared expenses',
      subtitle: 'Split with friends, settle via UPI',
      onPress: () => { haptics.light(); navigation.navigate('Groups'); },
    },
    { icon: 'list', label: 'Manage Categories', subtitle: 'Add custom expense & income types', onPress: () => { haptics.light(); setSubScreen('categories'); } },
    { icon: 'upload', label: 'Export Data', subtitle: 'Download your transactions', onPress: () => { haptics.light(); setSubScreen('export'); } },
    { icon: 'message-circle', label: 'Send Feedback', subtitle: 'Goes straight to the Ari team', onPress: handleOpenFeedback },
    { icon: 'shield', label: 'Privacy Policy', subtitle: 'How we protect your data', onPress: handlePrivacy },
    { icon: 'book-open', label: 'Terms of Service', subtitle: 'Rules for using Ari', onPress: handleTerms },
    { icon: 'help-circle', label: 'Help & Support', subtitle: 'FAQs and contact us', onPress: handleHelp },
    { icon: 'star', label: 'Rate Ari', subtitle: 'Love Ari? Let us know!', onPress: handleRate },
    { icon: 'info', label: 'About', subtitle: `Version ${Constants.expoConfig?.version ?? '1.2.0'}`, onPress: () => { haptics.light(); setSubScreen('about'); } },
  ];

  return (
    <ScreenShell edges={['top']} backgroundColor={c.cream}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: c.ink }]}>{phrase("Settings")}</Text>
        <LanguageControl />
        <NotificationPreferences />
        <MeasurementConsent />
        <AiReportConsent />

        {/* Profile Card */}
        <AnimatedEntry delay={0}>
          <TouchableOpacity
            style={styles.profileCard}
            onPress={handleOpenProfile}
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityLabel={`Edit profile name. Current name ${user?.name ?? 'User'}`}
          >
            <View style={styles.avatarLarge}>
              <Text style={styles.avatarInitial}>
                {(user?.name ?? 'U')[0].toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name ?? 'User'}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
            </View>
            <View style={styles.profileEdit}>
              <Icon name="edit" size={18} color={color.forest} />
              <Text style={styles.profileEditText}>{phrase("Edit")}</Text>
            </View>
          </TouchableOpacity>
        </AnimatedEntry>

        {/* Profile Details */}
        <AnimatedEntry delay={80}>
          <View style={styles.detailsCard}>
            {[
              { label: phrase("Age Group"), value: AGE_LABELS[user?.ageGroup ?? ''] ?? user?.ageGroup, emoji: '📅' },
              { label: phrase("Monthly Income"), value: getIncomeLabels(user?.country)[user?.incomeBracket ?? ''] ?? user?.incomeBracket, emoji: '💰' },
              { label: phrase("Main Goal"), value: GOAL_LABELS[user?.mainGoal ?? ''] ?? user?.mainGoal, emoji: '🎯' },
            ].map((item, i, arr) => (
              <View key={item.label}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailEmoji}>{item.emoji}</Text>
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>{phrase(item.label)}</Text>
                    <Text style={styles.detailValue}>{item.value === 'not_set' ? '—' : item.value ?? '—'}</Text>
                  </View>
                </View>
                {i < arr.length - 1 && <View style={styles.separator} />}
              </View>
            ))}
          </View>
        </AnimatedEntry>

        {/* Country / Locale — drives currency, number format, and which
            country-specific toolkits (e.g. Indian Tax Estimator) appear */}
        <AnimatedEntry delay={110}>
          <View style={styles.menuCard}>
            <CountryPicker
              value={user?.country ?? 'IN'}
              onChange={handleCountryChange}
            />
            <Text style={styles.countryHint}>
              {phrase("Sets your currency, number format, and locale-specific tools.")}</Text>
          </View>
        </AnimatedEntry>

        {/* Toggles */}
        <AnimatedEntry delay={140}>
          <View style={styles.menuCard}>
            <View style={styles.toggleRow}>
              <View style={styles.menuIconWrap}>
                <Icon name="bell" size={20} color={color.inkFaint} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{phrase("Tomo Check-ins")}</Text>
                <Text style={styles.menuSubtitle}>
                  {notificationsEnabled
                    ? `Twice a week at ${formatTime12h(reminderHour, reminderMinute)}`
                    : 'Optional, low-pressure money check-ins'}
                </Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleNotifications}
                trackColor={{ false: color.line, true: color.forest2 }}
                thumbColor={notificationsEnabled ? color.forest : color.inkFaint}
                accessibilityLabel={phrase("Toggle Tomo check-ins")}
              />
            </View>
            {notificationsEnabled && (
              <>
                <View style={styles.separator} />
                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={handleOpenTimePicker}
                  activeOpacity={0.7}
                  accessibilityLabel={phrase("Change reminder time")}
                  accessibilityRole="button"
                >
                  <View style={styles.menuIconWrap}>
                    <Icon name="clock" size={20} color={color.inkFaint} />
                  </View>
                  <View style={styles.menuText}>
                    <Text style={styles.menuLabel}>{phrase("Check-in Time")}</Text>
                    <Text style={styles.menuSubtitle}>{phrase("Tap to change when Tomo checks in")}</Text>
                  </View>
                  <Text style={styles.timeValue}>
                    {formatTime12h(reminderHour, reminderMinute)}
                  </Text>
                </TouchableOpacity>
                {Platform.OS === 'ios' && timePickerVisible && (
                  <View style={styles.iosPickerWrap}>
                    <DateTimePicker
                      value={(() => {
                        const d = new Date();
                        d.setHours(reminderHour, reminderMinute, 0, 0);
                        return d;
                      })()}
                      mode="time"
                      display="spinner"
                      onChange={handleTimeChange}
                      themeVariant="dark"
                    />
                    <TouchableOpacity
                      style={styles.iosPickerDone}
                      onPress={() => setTimePickerVisible(false)}
                    >
                      <Text style={styles.iosPickerDoneText}>{phrase("Done")}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
            {biometricAvailable && (
              <>
                <View style={styles.separator} />
                <View style={styles.toggleRow}>
                  <View style={styles.menuIconWrap}>
                    <Icon name="fingerprint" size={20} color={color.inkFaint} />
                  </View>
                  <View style={styles.menuText}>
                    <Text style={styles.menuLabel}>{phrase("Biometric Lock")}</Text>
                    <Text style={styles.menuSubtitle}>
                      {biometricEnabled ? 'App requires authentication' : 'Secure with fingerprint/face'}
                    </Text>
                  </View>
                  <Switch
                    value={biometricEnabled}
                    onValueChange={handleBiometric}
                    trackColor={{ false: color.line, true: color.forest2 }}
                    thumbColor={biometricEnabled ? color.forest : color.inkFaint}
                    accessibilityLabel={phrase("Toggle biometric lock")}
                  />
                </View>
              </>
            )}
            <View style={styles.separator} />
            <View style={styles.toggleRow}>
              <View style={styles.menuIconWrap}>
                <Icon name={isPrivate ? 'eye-off' : 'eye'} size={20} color={color.inkFaint} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{phrase("Private Mode")}</Text>
                <Text style={styles.menuSubtitle}>
                  {isPrivate ? 'Amounts hidden across the app' : 'Hide balances in public'}
                </Text>
              </View>
              <Switch
                value={isPrivate}
                onValueChange={() => {
                  haptics.light();
                  togglePrivate();
                }}
                trackColor={{ false: color.line, true: color.forest2 }}
                thumbColor={isPrivate ? color.forest : color.inkFaint}
                accessibilityLabel={phrase("Toggle private mode")}
              />
            </View>
          </View>
        </AnimatedEntry>

        {/* Appearance (Sprint 3 groundwork — dark mode gated until Sprint 4) */}
        <AnimatedEntry delay={180}>
          <View style={styles.menuCard}>
            <View style={styles.toggleRow}>
              <View style={styles.menuIconWrap}>
                <Icon name="moon" size={20} color={color.inkFaint} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{phrase("Appearance")}</Text>
                <Text style={styles.menuSubtitle}>
                  {darkEnabled ? 'Choose how Ari looks' : 'Dark mode is coming soon'}
                </Text>
              </View>
            </View>
            <View style={styles.segment}>
              {(['system', 'light', 'dark'] as ThemePreference[]).map((opt) => {
                const isDark = opt === 'dark';
                const disabled = isDark && !darkEnabled;
                const active = themePref === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    disabled={disabled}
                    activeOpacity={0.8}
                    onPress={() => {
                      haptics.light();
                      setThemePref(opt);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled }}
                    accessibilityLabel={`${opt} appearance${disabled ? ', coming soon' : ''}`}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && styles.segmentTextActive,
                        disabled && styles.segmentTextDisabled,
                      ]}
                    >
                      {opt === 'system' ? 'System' : opt === 'light' ? 'Light' : 'Dark'}
                    </Text>
                    {disabled && <Text style={styles.soonBadge}>{phrase("Soon")}</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </AnimatedEntry>

        {/* Menu Items */}
        <AnimatedEntry delay={220}>
          <View style={styles.menuCard}>
            {menuItems.map((item, i) => (
              <View key={item.label}>
                <TouchableOpacity
                  style={styles.menuRow}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                  accessibilityLabel={phrase(item.label)}
                  accessibilityRole="button"
                >
                  <View style={styles.menuIconWrap}>
                    <Icon name={item.icon} size={20} color={color.inkFaint} />
                  </View>
                  <View style={styles.menuText}>
                    <Text style={[styles.menuLabel, item.destructive && { color: color.clay }]}>
                      {phrase(item.label)}
                    </Text>
                    {item.subtitle && (
                      <Text style={styles.menuSubtitle}>{phrase(item.subtitle)}</Text>
                    )}
                  </View>
                  <Icon name="chevron-right" size={18} color={color.inkFaint} />
                </TouchableOpacity>
                {i < menuItems.length - 1 && <View style={styles.separator} />}
              </View>
            ))}
          </View>
        </AnimatedEntry>

        {/* Tomo Branding */}
        <AnimatedEntry delay={240}>
          <View style={styles.brandRow}>
            <Icon name="bot" size={18} color={color.inkFaint} />
            <Text style={styles.brandText}>{phrase("Powered by Tomo AI")}</Text>
          </View>
        </AnimatedEntry>

        {/* Danger Zone */}
        <AnimatedEntry delay={300}>
          <View style={{ gap: 12 }}>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.8}
              accessibilityLabel={phrase("Sign Out")}
              accessibilityRole="button"
            >
              <View style={styles.logoutInner}>
                <Icon name="log-out" size={18} color={color.clay} />
                <Text style={styles.logoutText}>{phrase("Sign Out")}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleOpenDeleteAccount}
              activeOpacity={0.8}
              accessibilityLabel={phrase("Delete Account")}
              accessibilityRole="button"
            >
              <View style={styles.logoutInner}>
                <Icon name="trash" size={18} color={color.inkFaint} />
                <Text style={styles.deleteText}>{phrase("Delete Account")}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </AnimatedEntry>
      </ScrollView>

      {/* Android time picker — mounts only while open, then dismisses itself. */}
      {Platform.OS === 'android' && timePickerVisible && (
        <DateTimePicker
          value={(() => {
            const d = new Date();
            d.setHours(reminderHour, reminderMinute, 0, 0);
            return d;
          })()}
          mode="time"
          display="default"
          is24Hour={false}
          onChange={handleTimeChange}
        />
      )}

      {/* ── Profile Modal ──────────────────────────────────────────── */}
      <Modal visible={profileVisible} transparent animationType="slide" onRequestClose={() => setProfileVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{phrase("Edit profile")}</Text>
              <TouchableOpacity
                onPress={() => setProfileVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={phrase("Close profile editor")}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Icon name="x" size={22} color={color.inkSoft} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>{phrase("This is the name Ari and Tomo use across the app.")}</Text>
            <Text style={styles.fieldLabel}>{phrase("Display name")}</Text>
            <TextInput
              style={styles.profileInput}
              value={profileName}
              onChangeText={setProfileName}
              placeholder={phrase("Your name")}
              placeholderTextColor={color.inkFaint}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={80}
              returnKeyType="done"
              onSubmitEditing={() => { void handleSaveProfile(); }}
              accessibilityLabel={phrase("Profile display name")}
              testID="profile-name-input"
            />
            <TouchableOpacity
              style={[styles.submitBtn, (!profileName.trim() || profileLoading) && styles.submitBtnDisabled]}
              onPress={() => { void handleSaveProfile(); }}
              disabled={!profileName.trim() || profileLoading}
              accessibilityRole="button"
              accessibilityLabel={phrase("Save profile")}
            >
              {profileLoading ? <ActivityIndicator color={color.cream} /> : <Text style={styles.submitBtnText}>{phrase("Save profile")}</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Feedback Modal ─────────────────────────────────────────── */}
      <Modal visible={feedbackVisible} transparent animationType="slide" onRequestClose={() => { if (!feedbackBusy.current) setFeedbackVisible(false); }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{phrase("Send Feedback")}</Text>
              <TouchableOpacity disabled={feedbackLoading} accessibilityRole="button" accessibilityLabel={phrase("Close")} onPress={() => { if (!feedbackBusy.current) setFeedbackVisible(false); }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Icon name="x" size={22} color={color.inkSoft} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              {localizeCopy("We'd love to hear from you! Tell us what you like, what could be better, or any feature ideas. Your feedback is sent securely to the Ari team and reviewed personally.")}</Text>

            {/* Star Rating */}
            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>{localizeCopy("How's your experience?")}</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <TouchableOpacity
                    key={s}
                    accessibilityRole="button"
                    accessibilityLabel={`${phrase("How's your experience?")} ${s} / 5`}
                    accessibilityState={{ selected: feedbackRating === s }}
                    disabled={feedbackLoading}
                    onPress={() => { haptics.light(); setFeedbackRating(s); }}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  >
                    <Text style={[styles.starIcon, feedbackRating >= s && styles.starActive]}>
                      {feedbackRating >= s ? '★' : '☆'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TextInput
              style={styles.feedbackInput}
              placeholder={phrase("Write your feedback...")}
              placeholderTextColor={color.inkFaint}
              value={feedbackMessage}
              onChangeText={setFeedbackMessage}
              multiline
              numberOfLines={5}
              maxLength={1000}
              textAlignVertical="top"
            />

            <Text style={styles.charCount}>{feedbackMessage.length}/1000</Text>

            <TouchableOpacity
              style={[styles.submitBtn, (!feedbackMessage.trim() || feedbackLoading) && styles.submitBtnDisabled]}
              onPress={handleSubmitFeedback}
              disabled={!feedbackMessage.trim() || feedbackLoading}
              activeOpacity={0.8}
            >
              {feedbackLoading ? (
                <ActivityIndicator color={color.cream} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>{phrase("Submit Feedback")}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Delete Account Modal ───────────────────────────────────── */}
      <Modal visible={deleteVisible} transparent animationType="slide" onRequestClose={() => {
        if (!deleteBusy.current) { setDeleteVisible(false); setDeletePassword(''); setShowDeletePassword(false); }
      }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: color.clay }]}>{phrase("Delete Account")}</Text>
              <TouchableOpacity disabled={deleteLoading} accessibilityRole="button" accessibilityLabel={phrase("Close")} onPress={() => {
                if (!deleteBusy.current) { setDeleteVisible(false); setDeletePassword(''); setShowDeletePassword(false); }
              }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Icon name="x" size={22} color={color.inkSoft} />
              </TouchableOpacity>
            </View>

            <View style={styles.warningBox}>
              <Icon name="alert-triangle" size={20} color={color.clay} />
              <Text style={styles.warningText}>
                {phrase("This will permanently delete your account, all transactions, budgets, savings goals, and financial data. This cannot be undone.")}</Text>
            </View>

            <Text style={styles.warningText}>{phrase('Confirm with your password or sign in again with your linked provider.')}</Text>
            {providerLoadError && <TouchableOpacity onPress={() => setProviderLoadAttempt(value => value + 1)} disabled={deleteLoading} accessibilityRole="button">
              <Text style={styles.fieldLabel}>{phrase('Retry sign-in options')}</Text>
            </TouchableOpacity>}
            {(['google', 'apple'] as const).filter(provider => deleteProviders.includes(provider)).map(provider =>
              <TouchableOpacity key={provider} disabled={deleteLoading} accessibilityRole="button" style={styles.deleteBtnConfirm}
                onPress={() => void handleConfirmDelete(provider)}>
                <Text style={styles.deleteBtnConfirmText}>{phrase(provider === 'google' ? 'Confirm deletion with Google' : 'Confirm deletion with Apple')}</Text>
              </TouchableOpacity>)}
            <Text style={styles.fieldLabel}>{phrase("Enter your password to confirm")}</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder={phrase("Password")}
                placeholderTextColor={color.inkFaint}
                value={deletePassword}
                editable={!deleteLoading}
                onChangeText={setDeletePassword}
                secureTextEntry={!showDeletePassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowDeletePassword(!showDeletePassword)}
                style={styles.eyeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name={showDeletePassword ? 'eye-off' : 'eye'} size={20} color={color.inkFaint} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.deleteBtnConfirm, (!deletePassword.trim() || deleteLoading) && styles.submitBtnDisabled]}
              onPress={() => void handleConfirmDelete()}
              disabled={!deletePassword.trim() || deleteLoading}
              activeOpacity={0.8}
            >
              {deleteLoading ? (
                <ActivityIndicator color={color.cream} size="small" />
              ) : (
                <Text style={styles.deleteBtnConfirmText}>{phrase("Permanently Delete My Account")}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },
  screenTitle: {
    fontFamily: font.displayBold,
    fontSize: 26, color: color.ink, marginBottom: 20,
  },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: color.card, borderRadius: 16,
    borderWidth: 1, borderColor: color.line,
    padding: 20, marginBottom: 16,
  },
  avatarLarge: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: color.forest, alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: { fontFamily: font.displayBold, fontSize: 28, color: color.cream },
  profileInfo: { flex: 1 },
  profileName: { fontFamily: font.displaySemi, fontSize: 20, color: color.ink, marginBottom: 4 },
  profileEmail: { fontFamily: font.body, fontSize: 14, color: color.inkSoft },
  profileEdit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  profileEditText: { fontFamily: font.bodySemi, fontSize: 13, color: color.forest },
  profileInput: {
    backgroundColor: color.cream2, borderRadius: 12,
    borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 16, paddingVertical: 14,
    fontFamily: font.body, fontSize: 16, color: color.ink,
    marginBottom: 20,
  },
  detailsCard: {
    backgroundColor: color.card, borderRadius: 16,
    borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 16, marginBottom: 16,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  detailEmoji: { fontSize: 22, width: 30, textAlign: 'center' },
  detailText: { flex: 1 },
  detailLabel: { fontFamily: font.body, fontSize: 12, color: color.inkSoft, marginBottom: 2 },
  detailValue: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink },
  menuCard: {
    backgroundColor: color.card, borderRadius: 16,
    borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 16, marginBottom: 24,
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14,
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14,
  },
  menuIconWrap: { width: 30, alignItems: 'center', justifyContent: 'center' },
  menuText: { flex: 1 },
  menuLabel: { fontFamily: font.bodyMed, fontSize: 15, color: color.ink },
  menuSubtitle: { fontFamily: font.body, fontSize: 12, color: color.inkSoft, marginTop: 2 },
  separator: { height: 1, backgroundColor: color.line, marginLeft: 42 },
  countryHint: {
    fontFamily: font.body, fontSize: 12, color: color.inkFaint,
    paddingBottom: 14, marginTop: 2,
  },
  segment: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: color.cream2,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  segmentBtnActive: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line },
  segmentText: { fontFamily: font.bodyMed, fontSize: 13, color: color.inkSoft },
  segmentTextActive: { color: color.ink, fontFamily: font.bodySemi },
  segmentTextDisabled: { color: color.inkFaint },
  soonBadge: {
    fontFamily: font.bodySemi,
    fontSize: 9,
    color: color.clay,
    backgroundColor: color.clayTint,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden',
    textTransform: 'uppercase',
  },
  timeValue: {
    fontFamily: font.bodySemi,
    fontSize: 15, color: color.forest, paddingHorizontal: 4,
  },
  iosPickerWrap: { paddingTop: 8, paddingBottom: 12, alignItems: 'center' },
  iosPickerDone: {
    marginTop: 4, paddingHorizontal: 24, paddingVertical: 10,
    borderRadius: 10, backgroundColor: color.forest,
  },
  iosPickerDoneText: { fontFamily: font.bodySemi, fontSize: 14, color: color.cream },
  brandRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginBottom: 20,
  },
  brandText: { fontFamily: font.body, fontSize: 13, color: color.inkFaint },
  logoutBtn: {
    borderWidth: 1.5, borderColor: color.clay,
    borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', backgroundColor: color.clayTint,
  },
  logoutInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoutText: { fontFamily: font.bodySemi, fontSize: 16, color: color.clay },
  deleteBtn: {
    borderWidth: 1, borderColor: color.line,
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  deleteText: { fontFamily: font.bodyMed, fontSize: 14, color: color.inkFaint },

  // ── Modal styles ──────────────────────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(35,41,31,0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: color.card, borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  modalTitle: { fontFamily: font.displaySemi, fontSize: 20, color: color.ink },
  modalSubtitle: {
    fontFamily: font.body, fontSize: 14, color: color.inkSoft, lineHeight: 20, marginBottom: 20,
  },

  // Feedback
  ratingRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  ratingLabel: { fontFamily: font.body, fontSize: 14, color: color.inkSoft },
  starsRow: { flexDirection: 'row', gap: 6 },
  starIcon: { fontSize: 28, color: color.inkFaint },
  starActive: { color: color.gold },
  feedbackInput: {
    backgroundColor: color.cream2, borderRadius: 12,
    borderWidth: 1, borderColor: color.line,
    padding: 16, fontFamily: font.body, fontSize: 15, color: color.ink,
    minHeight: 120, textAlignVertical: 'top',
  },
  charCount: {
    fontFamily: font.body, fontSize: 12, color: color.inkFaint, textAlign: 'right', marginTop: 6, marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: color.forest, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { fontFamily: font.bodySemi, fontSize: 16, color: color.cream },

  // Delete Account
  warningBox: {
    flexDirection: 'row', gap: 12, backgroundColor: color.clayTint,
    borderRadius: 12, padding: 14, marginBottom: 20, alignItems: 'flex-start',
  },
  warningText: {
    fontFamily: font.body, flex: 1, fontSize: 13, color: color.clay, lineHeight: 19,
  },
  fieldLabel: {
    fontFamily: font.bodyMed, fontSize: 13, color: color.inkSoft, marginBottom: 8,
  },
  passwordRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.cream2, borderRadius: 12,
    borderWidth: 1, borderColor: color.line,
    marginBottom: 20,
  },
  passwordInput: {
    flex: 1, padding: 16, fontFamily: font.body, fontSize: 15, color: color.ink,
  },
  eyeBtn: { paddingHorizontal: 14 },
  deleteBtnConfirm: {
    backgroundColor: color.clay, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  deleteBtnConfirmText: { fontFamily: font.bodySemi, fontSize: 15, color: color.cream },
});
