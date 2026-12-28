import { useMemo, useState } from 'react';
import { View, Text, Image, Pressable, TextInput, StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { Images } from '@/src/assets/images';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatINR } from '@/src/utils/format';

import type { PrizeGroup } from '@/src/api/ts/result';

/** 奖级卡片：奖级名 + 金额 + 号码流式排布（每行 4 个），点击号码可复制。 */
export function PrizeTierCard({ group }: { group: PrizeGroup }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Image source={Images.trophy} style={styles.trophy} resizeMode="contain" />
        <Text style={styles.tierLabel}>{group.label}</Text>
        <Text style={styles.amount}>{formatINR(group.amount)}</Text>
      </View>
      {group.region ? <Text style={styles.region}>{group.region}</Text> : null}
      {group.numbers.length > 0 ? (
        <NumberGrid numbers={group.numbers} />
      ) : (
        <Text style={styles.pendingText}>Prize pending</Text>
      )}
    </View>
  );
}

/** 号码网格（每行 4 列，点击复制）。 */
function NumberGrid({ numbers }: { numbers: string[] }) {
  return (
    <View style={styles.grid}>
      {numbers.map((n, i) => (
        <Pressable key={`${n}-${i}`} style={styles.num} onPress={() => copyNumber(n)}>
          <Text style={styles.numText}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}

async function copyNumber(value: string): Promise<void> {
  try {
    await Clipboard.setStringAsync(value);
    Toast.show('Number copied');
  } catch {
    Toast.show('Copy not available');
  }
}

/** 详情页 "Find your number" 本地过滤（仅当前期次；A9：输入变化即时重查，清空取消高亮）。 */
export function NumberFinder({ prizes }: { prizes: PrizeGroup[] }) {
  const [query, setQuery] = useState('');
  const digits = useMemo(() => query.replace(/[^0-9]/g, ''), [query]);
  const isDigitQuery = digits.length >= 2;

  const matches = useMemo(() => {
    if (!isDigitQuery) return null;
    const result: { group: PrizeGroup; numbers: string[] }[] = [];
    for (const group of prizes) {
      const hits = group.numbers.filter((n) => n.replace(/\D/g, '').includes(digits));
      if (hits.length > 0) result.push({ group, numbers: hits });
    }
    return result;
  }, [prizes, digits, isDigitQuery]);

  return (
    <View style={styles.finder}>
      <Text style={styles.finderTitle}>Find your number</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Enter ticket number digits"
        placeholderTextColor={Colors.hint}
        autoCapitalize="characters"
        keyboardType="numbers-and-punctuation"
        style={styles.input}
        accessibilityLabel="Find your number"
      />
      {!isDigitQuery ? null : matches && matches.length > 0 ? (
        <>
          <Text style={styles.hitCount}>
            {matches.reduce((acc, m) => acc + m.numbers.length, 0)} result
            {matches.reduce((acc, m) => acc + m.numbers.length, 0) === 1 ? '' : 's'} · tap to copy
          </Text>
          {matches.map(({ group, numbers }) => (
            <View key={group.tier} style={styles.hitGroup}>
              <Text style={styles.hitGroupLabel}>
                {group.label}
                {group.amount ? ` · ${formatINR(group.amount)}` : ''}
              </Text>
              <View style={styles.grid}>
                {numbers.map((n, i) => (
                  <Pressable key={`${n}-${i}`} style={styles.hitNum} onPress={() => copyNumber(n)}>
                    <Text style={styles.hitNumText}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.noHit}>No entries found. Check or clear your search.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x4,
  },
  trophy: {
    width: 20,
    height: 20,
  },
  tierLabel: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    flex: 1,
  },
  amount: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: '#92470D',
  },
  region: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: Space.x3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.x4,
    marginTop: Space.x6,
  },
  num: {
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    paddingHorizontal: Space.x4,
    paddingVertical: Space.x3,
  },
  numText: {
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  pendingText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: Space.x4,
  },
  finder: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x6,
    gap: Space.x4,
  },
  finderTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    paddingHorizontal: Space.x6,
    paddingVertical: Space.x5,
    fontSize: FontSize.md,
    color: Colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
  },
  hitCount: {
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  hitGroup: {
    gap: Space.x3,
  },
  hitGroupLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  hitNum: {
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTint,
    paddingHorizontal: Space.x4,
    paddingVertical: Space.x3,
  },
  hitNumText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
  noHit: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
});
