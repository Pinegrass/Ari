import {useLanguage as useCopyLanguage} from '../../i18n/LanguageContext';
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { color, font, type as typeScale } from '../../theme/tokens';
import { getBills } from '../../lib/bills';
import { selectUpcomingCharges, type UpcomingCharge } from '../../lib/upcomingCharges';
import { useData } from '../../context/DataContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { useLocale } from '../../hooks/useLocale';
import { todayISO } from '../../utils/dateHelpers';
import {currencyMinorUnit} from '../../utils/globalLocales';
import {toMinorUnits,fromMinorUnits} from '../../utils/moneyUnits';



/**
 * The full next-30-days view of upcoming charges for the Trends screen (D2) —
 * bills + recurring projections, with a projected total. The Dashboard card
 * shows the soonest 4; this shows everything so the user can see the month's
 * committed outflow at a glance.
 */
export default function UpcomingChargesSection() {
 const {phrase:localizeCopy}=useCopyLanguage();
  const { formatAmount } = usePrivacy();
  const { transactions } = useData();
  const { locale } = useLocale();
  const [charges, setCharges] = useState<UpcomingCharge[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getBills().then((all) => {
        if (active) setCharges(selectUpcomingCharges(all, transactions, new Date(todayISO(locale.timezone) + 'T12:00:00'), 30, locale.currency));
      }).catch(() => { if(active) setCharges(null); });
      return () => {
        active = false;
      };
    }, [transactions, locale.currency, locale.timezone]),
  );

  if (!charges || charges.length === 0) return null;

  const digits=currencyMinorUnit(locale.currency);
  const totalMinor = charges.reduce((sum, charge) => sum + (toMinorUnits(charge.amount,digits) ?? 0), 0);
  const total = Number.isSafeInteger(totalMinor) ? fromMinorUnits(totalMinor,digits) : null;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>{localizeCopy("Upcoming charges")}</Text>
        <Text style={styles.total}>{total===null ? '—' : formatAmount(total)} · {localizeCopy("30 days")}</Text>
      </View>

      {charges.map((charge) => (
        <View key={charge.key} style={styles.row}>
          <View style={[styles.dot, charge.daysUntil <= 1 && styles.dotSoon]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{charge.name}</Text>
            <Text style={styles.meta}>
              {charge.daysUntil <= 0 ? localizeCopy("Due today") : charge.daysUntil === 1 ? localizeCopy("Due tomorrow") : localizeCopy("Due in {count} days").replace("{count}", String(charge.daysUntil))}
              {charge.source === 'recurring' ? ` · ${localizeCopy('Recurring')}` : ` · ${localizeCopy('Bill')}`}
            </Text>
          </View>
          <Text style={styles.amount}>{formatAmount(charge.amount)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.line,
    padding: 16,
    marginTop: 16,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  title: { fontFamily: font.displaySemi, fontSize: typeScale.sectionHead, color: color.forestDeep },
  total: { fontFamily: font.bodySemi, fontSize: 12.5, color: color.moss },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.moss },
  dotSoon: { backgroundColor: color.clay },
  name: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink },
  meta: { fontFamily: font.body, fontSize: typeScale.caption, color: color.inkSoft, marginTop: 1 },
  amount: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink },
});
