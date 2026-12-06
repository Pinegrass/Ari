import {useLanguage as useCopyLanguage} from '../i18n/LanguageContext';
import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font } from '../theme/tokens';
import Icon from './ui/Icon';
import { useLocale } from '../hooks/useLocale';
import Button from './ui/Button';
import type { Category, TransactionType } from '../types';
import { categoryDisplayLabel, getCategoryDef } from '../constants/categories';

interface Props {
  visible: boolean;
  inline?: boolean;
  confidence: number;       // 0–1
  amount: number;
  category: Category;
  type: TransactionType;
  merchant?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Spec §5.1: "If confidence < 0.70: return to user with 'Confirm this
 * category?' prompt before saving." Shown after the Gemini fallback
 * parser returns a low-confidence result — user can tap Confirm to
 * accept the AI's guess, or Edit to tweak the form before saving.
 */
export default function ConfidenceConfirmSheet({
  visible,
  inline = false,
  amount,
  category,
  type,
  merchant,
  onConfirm,
  onCancel,
}: Props) {
 const {phrase:localizeCopy}=useCopyLanguage();
  const insets = useSafeAreaInsets();
  const { formatCurrency } = useLocale();

  const content = (
        <View style={[styles.sheet, inline ? styles.inline : { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
          {!inline && <View style={styles.handle} />}
          <View style={styles.iconContainer}>
            <Icon name="help-circle" size={40} color={color.forest} />
          </View>
          <Text style={styles.title}>{localizeCopy("Confirm this category?")}</Text>
          <Text style={styles.message}>
            {localizeCopy('AI suggested these details. Check them before saving.')}{'\n'}
            <Text style={styles.bold}>{categoryDisplayLabel(getCategoryDef(category), localizeCopy)}</Text> · {localizeCopy(type === 'income' ? 'Income' : 'Expense')}
            {merchant ? ` · ${merchant}` : ''}
            {amount > 0 ? ` · ${formatCurrency(amount)}` : ''}

          </Text>
          <View style={styles.buttons}>
            <Button
              variant="secondary"
              onPress={onCancel}
              style={styles.btn}
              accessibilityLabel={localizeCopy("Edit")}
            >
              {localizeCopy("Edit")}</Button>
            <Button
              variant="primary"
              onPress={onConfirm}
              style={styles.btn}
              accessibilityLabel={localizeCopy("Confirm the AI's parse")}
            >
              {localizeCopy("Confirm")}
            </Button>
          </View>
        </View>
  );
  if (inline) return visible ? content : null;
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <TouchableWithoutFeedback onPress={onCancel}><View style={styles.overlay} /></TouchableWithoutFeedback>
      <View style={styles.sheetWrapper}>{content}</View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inline: { borderRadius: 16, borderWidth: 1, marginTop: 12, padding: 16, paddingBottom: 16 },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(35,41,31,0.55)',
  },
  sheetWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  sheet: {
    backgroundColor: color.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: color.line,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: color.line,
    borderRadius: 2,
    marginBottom: 20,
  },
  iconContainer: { marginBottom: 12 },
  title: {
    fontSize: 18,
    fontFamily: font.displayBold,
    color: color.ink,
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: color.inkSoft,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  bold: { fontFamily: font.bodyBold, color: color.ink },
  buttons: { flexDirection: 'row', gap: 12, width: '100%' },
  btn: { flex: 1 },
});
