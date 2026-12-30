import { useMemo, useState } from 'react';
import { View, Text, Image, Pressable, ScrollView, TextInput, RefreshControl, StyleSheet } from 'react-native';
import { router, useCanGoBack } from 'expo-router';

import { Images } from '@/src/assets/images';
import { TimeFilterPicker } from '@/src/components/TimeFilterPicker';
import { LotteryCard } from '@/src/components/LotteryCard';
import { PageNavBar } from '@/src/components/PageNavBar';
import { LinearGradient } from '@/src/components/LinearGradient';
import { LotteryCardSkeleton } from '@/src/components/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/EmptyState';
import { useLotteries } from '@/src/hooks/useLotteries';
import { useResults } from '@/src/hooks/useResults';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { Toast } from '@/src/lib/toast';
import { RESULT_CARD_STATUS } from '@/src/components/StatusBadge';
import { formatDateDDMMYYYY, formatDateISO, chunkPairs } from '@/src/utils/format';

import type { ResultStatus, ResultSummary } from '@/src/api/ts/result';

/**
 * Result 详情页（Draw list 筛选页，设计 23:890 v2 "Detail page"）：
 * 「‹ Result」返回导航（160:773: 高44, chevron 24 @x12, 标题 Result 16/600 居中）
 * → 彩种 chips → 搜索框(黑放大镜+绿刷新) → 双日期 chip(– 分隔) →
 * 状态 tabs(渐变底+2px 绿下划线) → 双列开奖卡网格。
 * 入口：首页 Explore "See all"（router.navigate /draw-list）。
 * 筛选：彩种/搜索/状态/日期范围本地过滤 results。
 */

/** 状态 tab（设计 25:1153）：All states / Full / Flash / Corrected / Pending。 */
const STATUS_TABS: { key: string; label: string; status?: ResultStatus }[] = [
  { key: 'all', label: 'All states' },
  { key: 'full', label: 'Full', status: 'COMPLETE' },
  { key: 'flash', label: 'Flash', status: 'PARTIAL' },
  { key: 'corrected', label: 'Corrected', status: 'CORRECTED' },
  { key: 'pending', label: 'Pending', status: 'PENDING' },
];

const M = 12; // 内容左右边距（375 屏，内容 351 → 各 12）

export default function DrawListScreen() {
  const canGoBack = useCanGoBack();
  const { data: lotteries } = useLotteries();
  const results = useResults({ pageSize: 50 });
  const [lotCode, setLotCode] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusKey, setStatusKey] = useState('all');
  const [fromDate, setFromDate] = useState<string | null>(null);
  const [toDate, setToDate] = useState<string | null>(null);
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);

  const chips = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const m of lotteries ?? []) {
      if (!seen.has(m.shortCode)) {
        seen.add(m.shortCode);
        list.push(m.shortCode);
      }
    }
    return list;
  }, [lotteries]);

  const metaByCode = useMemo(() => new Map((lotteries ?? []).map((m) => [m.code, m])), [lotteries]);

  const statusFilter = STATUS_TABS.find((t) => t.key === statusKey)?.status;
  const items = useMemo(() => {
    const all = results.data?.items ?? [];
    const q = query.trim().toLowerCase();
    return all.filter((r) => {
      if (lotCode && r.lotteryCode !== lotCode) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (fromDate && formatDateISO(r.drawDate) < formatDateISO(fromDate)) return false;
      if (toDate && formatDateISO(r.drawDate) > formatDateISO(toDate)) return false;
      if (q && ![r.lotteryName, r.drawNo, formatDateDDMMYYYY(r.drawDate)].some((v) => v.toLowerCase().includes(q)))
        return false;
      return true;
    });
  }, [results.data, lotCode, statusFilter, fromDate, toDate, query]);

  /** 跳转详情时带上 status/name/drawNo，让详情页加载期骨架紧贴真实状态（不猜、不跳动）。 */
  const openDetail = (item: ResultSummary) =>
    router.navigate({
      pathname: '/draw-detail',
      params: { id: item.id, status: item.status, name: item.lotteryName, drawNo: item.drawNo },
    });

  /** 网格单元（与首页同款：列内 flex 1 等分，行内 columnGap 8 卡距）。 */
  const renderGridCard = (item: ResultSummary) => {
    const st = RESULT_CARD_STATUS[item.status];
    return (
      <View style={styles.gridCol}>
        <LotteryCard
          item={item}
          meta={metaByCode.get(item.lotteryCode)}
          onPress={() => openDetail(item)}
          statusLabelOverride={st.label}
          statusColorOverride={st.color}
        />
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      {/* Result 导航（160:773）：状态栏避让 + chevron 24 @x12 + 居中标题 Result 16/600 */}
      <PageNavBar title="Result" onBack={() => (canGoBack ? router.back() : router.navigate('/'))} />

      <ScrollView
        contentContainerStyle={styles.content}
        scrollEnabled={!results.isLoading}
        refreshControl={
          <RefreshControl
            refreshing={results.isRefetching}
            onRefresh={() => results.refetch().then(() => undefined)}
            tintColor={Colors.primary}
          />
        }
      >
        {/* 彩种 chips（25:1142：44×28 r14 间距 6，选中 #008365 白字，未选白底 #5E6662 字） */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <Chip label="All" active={lotCode === null} onPress={() => setLotCode(null)} />
          {chips.map((code) => (
            <Chip key={code} label={code} active={lotCode === code} onPress={() => setLotCode(code)} />
          ))}
        </ScrollView>

        {/* 搜索框（23:1072：351×44 r10 白底 1px #000@10%，黑放大镜 20 + 占位 12 + 绿刷新 20） */}
        <View style={styles.search}>
          <Image source={Images.icSearchBlack} style={styles.searchIcon} resizeMode="contain" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search lottery, period or date"
            placeholderTextColor={Colors.muted}
            style={styles.searchText}
            accessibilityLabel="Search lottery"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh"
            hitSlop={6}
            onPress={() => results.refetch()}
          >
            <Image source={Images.refresh} style={styles.searchIcon} resizeMode="contain" />
          </Pressable>
        </View>

        {/* 日期范围（23:1085：双 chip 169×40 r8 白底 1px 描边，间距 13，中间 – #5E6662） */}
        <View style={styles.dateRow}>
          <Pressable accessibilityRole="button" style={styles.dateChip} onPress={() => setPicker('from')}>
            <Text style={[styles.dateText, { color: fromDate ? Colors.primary : Colors.hint }]}>
              {fromDate ? formatDateDDMMYYYY(fromDate) : 'Select date'}
            </Text>
            <Image source={Images.calendar} style={styles.dateIcon} resizeMode="contain" />
          </Pressable>
          <Text style={styles.dateDash}>–</Text>
          <Pressable accessibilityRole="button" style={styles.dateChip} onPress={() => setPicker('to')}>
            <Text style={[styles.dateText, { color: toDate ? Colors.primary : Colors.hint }]}>
              {toDate ? formatDateDDMMYYYY(toDate) : 'Select date'}
            </Text>
            <Image source={Images.calendar} style={styles.dateIcon} resizeMode="contain" />
          </Pressable>
        </View>

        {/* 状态 tabs（25:1155：全宽渐变 #FFF→#EFF5F1 + 底 1px #000@10；选中绿字 2px 绿下划线） */}
        <LinearGradient colors={['#FFFFFF', Colors.background]} style={styles.statusRow}>
          <View style={styles.statusTabs}>
            {STATUS_TABS.map((tab) => {
              const active = tab.key === statusKey;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[styles.statusTab, active ? styles.statusTabActive : null]}
                  onPress={() => setStatusKey(tab.key)}
                >
                  <Text style={[styles.statusTabText, { color: active ? Colors.primary : Colors.muted }]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </LinearGradient>

        {results.isLoading ? (
          <View style={styles.grid}>
            {[0, 1, 2, 3].map((row) => (
              <View key={row} style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <LotteryCardSkeleton />
                </View>
                <View style={styles.gridCol}>
                  <LotteryCardSkeleton />
                </View>
              </View>
            ))}
          </View>
        ) : results.isError ? (
          <ErrorState
            title="Results unavailable"
            subtitle="The source did not respond. Keep your cached data and retry."
            onRetry={() => results.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState title="No matching draws" subtitle="No draws match the current filters." />
        ) : (
          <View style={styles.grid}>
            {chunkPairs(items).map(([first, second]) => (
              <View key={first.id} style={styles.gridRow}>
                {renderGridCard(first)}
                {second ? renderGridCard(second) : <View style={styles.gridCol} />}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {picker ? (
        <TimeFilterPicker
          key={picker + (picker === 'from' ? fromDate : toDate)}
          visible
          value={picker === 'from' ? fromDate : toDate}
          minDate={picker === 'to' ? fromDate : null}
          maxDate={picker === 'from' ? toDate : null}
          onDisable={(iso) => {
            if (picker === 'to' && fromDate && iso < fromDate) {
              Toast.show(`Please pick a date on or after ${formatDateDDMMYYYY(fromDate)}`);
            } else if (picker === 'from' && toDate && iso > toDate) {
              Toast.show(`Please pick a date on or before ${formatDateDDMMYYYY(toDate)}`);
            }
          }}
          onClose={() => setPicker(null)}
          onSelect={(iso) => {
            // 选完日期即关闭弹框（与 check 页同口径）
            (picker === 'from' ? setFromDate : setToDate)(iso);
            setPicker(null);
          }}
          onClear={() => (picker === 'from' ? setFromDate(null) : setToDate(null))}
        />
      ) : null}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? styles.chipActive : null]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, { color: active ? Colors.white : Colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  /* Result 导航（160:773: 高44，chevron 24 @x12，标题 16/600 垂直居中，底部灰线） */
  nav: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: M,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  navBack: {
    position: 'absolute',
    left: M,
    top: 10,
    width: 24,
    height: 24,
  },
  navBackIcon: {
    width: 24,
    height: 24,
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    overflow: 'hidden',
  },
  content: { paddingTop: 14, paddingBottom: 24 },
  /* 彩种 chips（25:1142：间距 6；chip 44×28 r14，12/500） */
  chipsRow: {
    paddingHorizontal: M,
    gap: 6,
    paddingBottom: 9,
  },
  chip: {
    width: 44,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.accent,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  /* 搜索框（23:1072：351×44 r10 白底 1px #000@10%） */
  search: {
    height: 44,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginHorizontal: M,
  },
  searchIcon: {
    width: 20,
    height: 20,
  },
  searchText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
    marginLeft: 10,
    paddingVertical: 0,
  },
  /* 日期行（23:1085：两 chip 169×40 r8 白底 1px 描边，间距 13） */
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: M,
    marginTop: 12,
  },
  dateChip: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  dateText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  dateIcon: {
    width: 16,
    height: 16,
  },
  dateDash: {
    width: 13,
    textAlign: 'center',
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  /* 状态 tabs（25:1155：高40，gap 12，选中 2px 绿下划线） */
  statusRow: {
    marginTop: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.strokeSoft,
  },
  statusTabs: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: M,
    gap: 12,
  },
  statusTab: {
    height: 40,
    justifyContent: 'center',
  },
  statusTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  statusTabText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  /* 双列网格（与首页一致：左右外边距 10、列距 8、行距 10，列 flex:1 随屏宽自适应） */
  grid: {
    marginHorizontal: 10,
    marginTop: 12,
    rowGap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    columnGap: 8,
  },
  /* 占位列同列宽（flex:1），保证末卡落在左列 */
  gridCol: {
    flex: 1,
  },
});
