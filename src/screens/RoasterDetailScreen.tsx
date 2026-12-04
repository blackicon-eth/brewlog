import React, { useCallback, useMemo, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { getDb } from "../db/database";
import { listRoastersWithStats, type RoasterWithStats } from "../db/roasters";
import { listCoffeesWithStats, type CoffeeWithStats } from "../db/coffees";
import { websiteLabel, websiteUrl } from "../lib/website";
import { useI18n } from "../i18n/LocaleProvider";
import { AppText, Chevron, CoffeeCard, Fab, PhotoViewer, RatingChip, SegmentedTabs, type SegmentedTab, useAppModal } from "../components/ui";
import { colors, radii, spacing, screenTopGap, tightHeadline } from "../design/tokens";

type Nav = NativeStackNavigationProp<RootStackParamList, "RoasterDetail">;
type Rt = RouteProp<RootStackParamList, "RoasterDetail">;

// One roaster's page: who they are (picture, place, site, your notes), how their coffees
// have gone in the cup, and their bags in the ledger, behind the same Active / Archived
// filter as the Home shelf.
type ShelfView = "active" | "archived";
export function RoasterDetailScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<Rt>();
  const modal = useAppModal();
  const { t, tn } = useI18n();
  const [roaster, setRoaster] = useState<RoasterWithStats | null>(null);
  const [coffees, setCoffees] = useState<CoffeeWithStats[]>([]);
  const [view, setView] = useState<ShelfView>("active");
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const SHELF_OPTIONS = useMemo<SegmentedTab<ShelfView>[]>(
    () => [
      { value: "active", label: t("home.active") },
      { value: "archived", label: t("home.archived") },
    ],
    [t],
  );

  const load = useCallback(() => {
    (async () => {
      try {
        const db = await getDb();
        const [r] = await listRoastersWithStats(db, { id: params.roasterId });
        if (!r) {
          // Deleted underneath us (e.g. from its edit form): nothing left to show.
          nav.goBack();
          return;
        }
        setRoaster(r);
        setCoffees(await listCoffeesWithStats(db, { roasterId: params.roasterId }));
      } catch (e: any) {
        modal.alert(t("roasterDetail.loadErrorTitle"), String(e?.message ?? e));
      }
    })();
  }, [params.roasterId, nav, modal, t]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shown = useMemo(() => coffees.filter((c) => (view === "archived" ? c.archived : !c.archived)), [coffees, view]);
  const tally = roaster
    ? [tn("common.coffeeCount", roaster.coffeeCount), tn("common.brewCount", roaster.brewCount)].join(" · ")
    : "";

  const card = (c: CoffeeWithStats) => (
    <CoffeeCard
      key={c.id}
      kicker={c.origin}
      name={c.name}
      brewCount={c.brewCount}
      avg={c.avg}
      roastDate={c.roastDate}
      photoUri={c.coverPhotoUri}
      onPress={() => nav.navigate("CoffeeDetail", { coffeeId: c.id })}
    />
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + screenTopGap, paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => nav.goBack()} hitSlop={10} style={styles.backBtn} accessibilityRole="button" accessibilityLabel={t("common.back")}>
            <Chevron direction="left" size={12} thickness={2.5} color={colors.onSurface} />
          </Pressable>
          <Pressable
            onPress={() => nav.navigate("RoasterForm", { roasterId: params.roasterId })}
            style={styles.editBtn}
            accessibilityRole="button"
          >
            <AppText variant="labelMd" style={styles.editText}>{t("common.edit")}</AppText>
          </Pressable>
        </View>

        {roaster ? (
          <>
            {roaster.location ? <AppText variant="labelSm">{roaster.location}</AppText> : null}
            <View style={styles.titleRow}>
              <AppText variant="headlineLg" style={styles.title}>{roaster.name}</AppText>
              {roaster.avg != null ? <RatingChip value={roaster.avg} size="lg" /> : null}
            </View>
            <AppText variant="labelMd" style={styles.tally}>{tally}</AppText>

            {roaster.photoUri ? (
              <Pressable
                onPress={() => setViewerUri(roaster.photoUri!)}
                accessibilityRole="imagebutton"
                accessibilityLabel={t("coffeeDetail.viewPhotoA11y")}
                style={styles.photoWrap}
              >
                <Image source={{ uri: roaster.photoUri }} style={styles.photo} resizeMode="cover" />
              </Pressable>
            ) : null}

            {roaster.website ? (
              <Pressable
                onPress={() => void Linking.openURL(websiteUrl(roaster.website!))}
                hitSlop={8}
                accessibilityRole="link"
                accessibilityLabel={t("roasterDetail.websiteA11y", { site: websiteLabel(roaster.website) })}
                style={({ pressed }) => [styles.website, pressed && styles.websitePressed]}
              >
                <AppText variant="bodyMd" style={styles.websiteText}>{websiteLabel(roaster.website)}</AppText>
              </Pressable>
            ) : null}

            {roaster.notes ? <AppText variant="bodyLg" style={styles.notes}>{roaster.notes}</AppText> : null}

            {coffees.length === 0 ? (
              <View style={styles.empty}>
                <AppText variant="headlineMd" style={styles.emptyTitle}>{t("roasterDetail.emptyTitle")}</AppText>
                <AppText variant="bodyMd" style={styles.emptyBody}>{t("roasterDetail.emptyBody")}</AppText>
              </View>
            ) : (
              <>
                <SegmentedTabs options={SHELF_OPTIONS} value={view} onChange={setView} style={styles.toggle} />
                {shown.length > 0 ? (
                  <View style={styles.cards}>{shown.map(card)}</View>
                ) : (
                  <View style={styles.empty}>
                    <AppText variant="headlineMd" style={styles.emptyTitle}>
                      {view === "archived" ? t("home.emptyArchivedTitle") : t("roasterDetail.emptyActiveTitle")}
                    </AppText>
                    <AppText variant="bodyMd" style={styles.emptyBody}>
                      {view === "archived" ? t("home.emptyArchivedBody") : t("roasterDetail.emptyActiveBody")}
                    </AppText>
                  </View>
                )}
              </>
            )}
          </>
        ) : null}
      </ScrollView>
      {roaster ? (
        <Fab label={t("roasterDetail.addCoffee")} onPress={() => nav.navigate("CoffeeForm", { roasterId: params.roasterId })} noTabBar />
      ) : null}
      <PhotoViewer uri={viewerUri} onClose={() => setViewerUri(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.container },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  backBtn: { height: 34, justifyContent: "center" },
  editBtn: { borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.full, paddingHorizontal: 14, paddingVertical: 7 },
  editText: { color: colors.onSurfaceVariant },
  // Name on the left, the average rating pinned right on the same line (as on a brew).
  // flexShrink lets a long name wrap, with tight leading between its lines.
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14, marginTop: 6 },
  title: { flexShrink: 1, ...tightHeadline.lg },
  tally: { marginTop: 6, color: colors.secondary },
  // The roaster's own picture: a framed square like the coffee page's photo strip.
  photoWrap: { alignSelf: "flex-start", marginTop: 16 },
  photo: {
    width: 76, height: 76, borderRadius: radii.md, borderWidth: 1, borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
  },
  website: { alignSelf: "flex-start", marginTop: 12, borderRadius: radii.sm },
  websitePressed: { opacity: 0.55 },
  websiteText: { color: colors.primary, textDecorationLine: "underline" },
  notes: { marginTop: 16, color: colors.onSurface },
  // The Active / Archived filter: the Home shelf's own control, spaced like a section.
  toggle: { marginTop: spacing.section, marginBottom: spacing.stack },
  cards: { gap: spacing.stack },
  empty: { marginTop: 40, alignItems: "center", paddingHorizontal: 24 },
  // Roomy line box so EB Garamond descenders aren't clipped on Android.
  emptyTitle: { textAlign: "center", alignSelf: "stretch", lineHeight: 34, includeFontPadding: false },
  emptyBody: { textAlign: "center", marginTop: 8 },
});
