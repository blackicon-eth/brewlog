import React, { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { getDb } from "../db/database";
import { listRoastersWithStats, type RoasterWithStats } from "../db/roasters";
import { onLedgerReplaced } from "../lib/ledgerEvents";
import { AppText, Fab, RoasterCard, useAppModal } from "../components/ui";
import { colors, spacing, screenTopGap } from "../design/tokens";
import { useI18n } from "../i18n/LocaleProvider";

type Nav = NativeStackNavigationProp<RootStackParamList, "Main">;

// The Roasters tab: everyone who roasted a bag in the ledger, most recently brewed first,
// each with its shelf tally and average. A roaster opens its own page.
export function RoastersScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const modal = useAppModal();
  const { t, tn } = useI18n();
  const [roasters, setRoasters] = useState<RoasterWithStats[]>([]);
  // Gate the empty state on the first load, so it can't flash during the initial read.
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    (async () => {
      try {
        setRoasters(await listRoastersWithStats(await getDb()));
      } catch (e: any) {
        modal.alert(t("roasters.loadErrorTitle"), String(e?.message ?? e));
      } finally {
        setLoaded(true);
      }
    })();
  }, [modal, t]);

  // Tabs stay mounted: this fires when the stack pops back (a coffee or roaster saved
  // anywhere), and an import swaps the ledger out from under it.
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => onLedgerReplaced(load), [load]);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.masthead, { paddingTop: insets.top + screenTopGap }]}>
        <AppText variant="headlineLg" style={styles.title}>{t("roasters.title")}</AppText>
        {roasters.length > 0 ? (
          <AppText variant="labelMd" style={styles.subtitle}>{tn("common.roasterCount", roasters.length)}</AppText>
        ) : null}
      </View>
      <FlatList
        data={roasters}
        keyExtractor={(r) => r.id}
        showsVerticalScrollIndicator={false}
        style={styles.listArea}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <AppText variant="headlineMd" style={styles.emptyTitle}>{t("roasters.emptyTitle")}</AppText>
              <AppText variant="bodyMd" style={styles.emptyBody}>{t("roasters.emptyBody")}</AppText>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <RoasterCard
            name={item.name}
            location={item.location}
            coffeeCount={item.coffeeCount}
            brewCount={item.brewCount}
            avg={item.avg}
            photoUri={item.coverPhotoUri}
            onPress={() => nav.navigate("RoasterDetail", { roasterId: item.id })}
          />
        )}
      />
      <Fab label={t("roasters.addRoaster")} onPress={() => nav.navigate("RoasterForm", {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  // Same masthead as Brews/Tools: serif title, quiet tally beneath.
  masthead: { paddingHorizontal: spacing.container, paddingBottom: 12 },
  title: { marginTop: 6, lineHeight: 48 },
  subtitle: { marginTop: 8, color: colors.secondary },
  listArea: { flex: 1 },
  list: { paddingHorizontal: spacing.container, paddingTop: 6, paddingBottom: 128 },
  gap: { height: spacing.stack },
  empty: { marginTop: 48, alignItems: "center", paddingHorizontal: 24 },
  // Roomy line box so EB Garamond descenders aren't clipped on Android.
  emptyTitle: { textAlign: "center", alignSelf: "stretch", lineHeight: 34, includeFontPadding: false },
  emptyBody: { textAlign: "center", marginTop: 8 },
});
