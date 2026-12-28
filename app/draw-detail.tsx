import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Image, Linking, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { PrizeTierCard, NumberFinder } from '@/src/components/PrizeTierCard';
import { CardSkeleton } from '@/src/components/Skeleton';
import { ErrorState } from '@/src/components/EmptyState';
import { StatusBadge, statusSubtitle } from '@/src/components/StatusBadge';
import { useResultDetail, useResultSource } from '@/src/hooks/useResultDetail';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime } from '@/src/utils/format';

export default function DrawDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const resultId = id ?? null;
  const detail = useResultDetail(resultId);
  const source = useResultSource(resultId);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const d = detail.data;

  const openOfficial = () => {
    const url = source.data?.resultUrl;
    if (!url) {
      Toast.show('Official link is not available yet');
      return;
    }
    Linking.openURL(url).catch(() => Toast.show('Unable to open link'));
  };

  return (
    <View style={styles.screen}>
      <PageHeader />
      {detail.isLoading ? (
        <CardSkeleton />
      ) : detail.isError || !d ? (
        <ErrorState
          title="Result unavailable"
          subtitle="This draw could not be loaded. It may not be published yet."
          onRetry={() => detail.refetch()}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.meta}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{d.lotteryName}</Text>
              <Text style={styles.metaLine}>
                {formatDateDDMMYYYY(d.drawDate)} · {d.drawNo} · {formatDrawTime(d.drawTime) ?? ''} IST
              </Text>
            </View>
            <StatusBadge status={d.status} />
          </View>
          {statusSubtitle(d.status) ? <Text style={styles.subtitle}>{statusSubtitle(d.status)}</Text> : null}

          <View style={styles.finderWrap}>
            <NumberFinder prizes={d.prizes} />
          </View>

          {d.prizes.length > 0 ? (
            <View style={styles.prizeList}>
              {d.prizes.map((group) => (
                <PrizeTierCard key={group.tier} group={group} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyPrize}>
              <Text style={styles.emptyPrizeText}>No prize numbers have been published for this draw yet.</Text>
            </View>
          )}

          {d.notes.length > 0 ? (
            <View style={styles.notes}>
              {d.notes.map((note, i) => (
                <Text key={i} style={styles.notesText}>
                  {note}
                </Text>
              ))}
            </View>
          ) : null}

          <Pressable accessibilityRole="button" style={styles.verifyBtn} onPress={() => setVerifyOpen(true)}>
            <Text style={styles.verifyBtnText}>View Full Results &amp; Breakdown</Text>
          </Pressable>

          {verifyOpen ? (
            <View style={styles.official}>
              <Text style={styles.officialTitle}>Official verification</Text>
              <Text style={styles.officialText}>
                Results are checked against the official result list. Confirm the winning amount and eligibility on the
                official Kerala State Lotteries website before claiming a prize.
              </Text>
              <Pressable accessibilityRole="link" style={styles.officialLink} onPress={openOfficial}>
                <Text style={styles.officialLinkText}>Open official site</Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable accessibilityRole="button" style={styles.sourceToggle} onPress={() => setSourceOpen((v) => !v)}>
            <Text style={styles.sourceToggleText}>About Results</Text>
            <Image
              source={sourceOpen ? Images.chevronDown : Images.chevronRight}
              style={styles.sourceToggleIcon}
              resizeMode="contain"
            />
          </Pressable>
          {sourceOpen ? (
            <View style={styles.sourcePanel}>
              <Text style={styles.sourceText}>
                Results are collected from publicly available sources and verified before display. This app is not
                affiliated with the Kerala State Lotteries and does not sell tickets. Use the official gazette to
                confirm any result before claiming a prize.
              </Text>
              {source.data ? (
                <View style={styles.sourceMeta}>
                  <Text style={styles.sourceMetaText}>Source: {source.data.provider}</Text>
                  {source.data.fetchedAt ? (
                    <Text style={styles.sourceMetaText}>Fetched {source.data.fetchedAt}</Text>
                  ) : null}
                  {source.data.parserVersion ? (
                    <Text style={styles.sourceMetaText}>Parser {source.data.parserVersion}</Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Space.x8, gap: Space.x6 },
  meta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.x4,
  },
  name: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  metaLine: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: 2,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.statusPartial,
  },
  finderWrap: {
    marginBottom: Space.x2,
  },
  prizeList: {
    gap: Space.x5,
  },
  emptyPrize: {
    alignItems: 'center',
    paddingVertical: Space.x12,
  },
  emptyPrizeText: {
    fontSize: FontSize.md,
    color: Colors.muted,
    textAlign: 'center',
  },
  notes: {
    gap: Space.x3,
  },
  notesText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  verifyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    alignItems: 'center',
    paddingVertical: Space.x6,
  },
  verifyBtnText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  official: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Space.x6,
    gap: Space.x3,
  },
  officialTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  officialText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 18,
  },
  officialLink: {
    alignItems: 'center',
  },
  officialLinkText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  sourceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x3,
    paddingVertical: Space.x4,
  },
  sourceToggleText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  sourceToggleIcon: {
    width: 14,
    height: 14,
  },
  sourcePanel: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x6,
    gap: Space.x4,
  },
  sourceText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 18,
  },
  sourceMeta: {
    gap: 2,
  },
  sourceMetaText: {
    fontSize: FontSize.xs,
    color: Colors.hint,
  },
});
