import { termsHindi } from '../i18n/legalHindi';
import { useLanguage } from '../i18n/LanguageContext';
/* eslint-disable react/no-unescaped-entities */
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import ScreenShell from '../components/ScreenShell';
import { color, font } from '../theme/tokens';
import AnimatedEntry from '../components/ui/AnimatedEntry';
import Icon from '../components/ui/Icon';

interface Props { onBack: () => void; }

const LAST_UPDATED = '2026-12-04';

export default function TermsScreen({ onBack }: Props) {
  const {phrase, language, setLanguage}=useLanguage();
  const contentLanguage = language === 'hi' ? 'hi' : 'en';
  return (
    <ScreenShell edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={phrase('Go back')} onPress={onBack} style={styles.backBtn}>
          <Icon name="chevron-left" size={24} color={color.ink} />
        </TouchableOpacity>
        <Text accessibilityLanguage={language} style={styles.headerTitle}>{phrase('Terms of Service')}</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AnimatedEntry delay={0}>
          <TouchableOpacity accessibilityRole="button" onPress={() => { void setLanguage(language === 'hi' ? 'en' : 'hi'); }}><Text accessibilityLanguage={language === 'hi' ? 'en' : 'hi'} style={styles.lastUpdated}>{language === 'hi' ? 'Read in English' : 'हिन्दी में पढ़ें'}</Text></TouchableOpacity>
          <Text accessibilityLanguage={contentLanguage} style={styles.lastUpdated}>{language === 'hi' ? 'अंतिम अपडेट: 4 दिसंबर 2026' : `Last updated: ${LAST_UPDATED}`}</Text>
          {language === 'hi' ? termsHindi.map(([title, body]) => <View key={title}><Text accessibilityLanguage="hi" accessibilityRole="header" style={styles.sectionTitle}>{title}</Text><Text accessibilityLanguage="hi" style={styles.body}>{body}</Text></View>) : <>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>1. Acceptance of Terms</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            By downloading, installing, or using the Ari mobile application ("Ari" or the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree, do not use Ari.
          </Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            These Terms form a binding agreement between you and Pinegrass Technologies Private Limited ("Pinegrass", "we", "our", "us"), a company incorporated in India (CIN U62011MN2026PTC015607).
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>2. Eligibility</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            You must be at least 18 years of age to use Ari. By using Ari, you represent that you meet this age requirement. Available country and currency choices are shown during account setup. Financial tracking and language availability do not imply support for every country's financial or tax rules. Ari does not convert recorded amounts between currencies.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>3. Description of Service</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            Ari is a personal finance management application that helps you track expenses, manage budgets, set savings goals, review recorded-activity reports and optionally receive AI-powered spending coaching ("Tomo"). Tax estimates are unavailable while regional rules are reviewed. Ari does not provide financial, legal, or tax advice. All insights are informational only.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>4. User Accounts</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            You are responsible for maintaining the confidentiality of your account credentials. You agree to provide accurate information and to update it as necessary. We reserve the right to suspend or terminate accounts that violate these Terms.
          </Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            You may delete your account at any time through Settings. Account deletion is governed by our Privacy Policy.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>5. Free Access</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            This release of Ari is free and does not require a subscription or payment card. AI features may have usage limits. Any future paid offering will require a separate, explicit purchase; using this release does not enroll you in a paid plan. If you previously purchased a subscription, manage it through the provider used to purchase it.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>6. Acceptable Use</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            You agree not to:{'\n'}
            • Use Ari for any unlawful purpose{'\n'}
            • Attempt to gain unauthorized access to Ari's systems{'\n'}
            • Upload malicious code or attempt to disrupt the Service{'\n'}
            • Violate any applicable laws or regulations
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>7. Intellectual Property</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            Ari, its name, logo, design, and code are the intellectual property of Pinegrass Technologies Pvt. Ltd. You may not copy, modify, distribute, or create derivative works without our written permission.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>8. Limitation of Liability</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            To the maximum extent permitted by law, Pinegrass shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of Ari. Our total liability shall not exceed the amount you paid us in the 12 months preceding the claim, or ₹5,000, whichever is greater.
          </Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            Ari provides informational tools, not professional financial advice. You are solely responsible for your financial decisions.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>9. Disclaimer of Warranties</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            Ari is provided "as is" without warranties of any kind, express or implied. We do not warrant that Ari will be uninterrupted, error-free, or completely secure.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>10. Governing Law and Dispute Resolution</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            These Terms are governed by the laws of India. Any dispute arising from these Terms shall be subject to the exclusive jurisdiction of courts in Manipur, India. Before initiating formal proceedings, you agree to attempt resolution through our Grievance Officer at privacy@pinegrass.in.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>11. Changes to Terms</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            We may update these Terms from time to time. Material changes will be notified through the app. Continued use after changes constitutes acceptance.
          </Text>

          <Text accessibilityLanguage={contentLanguage} style={styles.sectionTitle}>12. Contact</Text>
          <Text accessibilityLanguage={contentLanguage} style={styles.body}>
            Pinegrass Technologies Pvt. Ltd.{'\n'}
            Email: privacy@pinegrass.in{'\n'}
            CIN: U62011MN2026PTC015607{'\n'}
            Manipur, India
          </Text>
          </>}
        </AnimatedEntry>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontFamily: font.display, fontWeight: '600', color: color.ink },
  content: { paddingHorizontal: 20, paddingBottom: 60 },
  lastUpdated: { fontSize: 12, color: color.inkFaint, marginBottom: 20, marginTop: 8 },
  sectionTitle: { fontSize: 16, fontFamily: font.display, fontWeight: '600', color: color.ink, marginTop: 24, marginBottom: 8 },
  body: { fontSize: 14, lineHeight: 22, color: color.inkSoft, marginBottom: 10 },
});
