import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Chevron } from "./ui";
import { CoverThumb } from "./ui/CoffeeCard";
import type { CoffeeWithStats } from "../db/coffees";
import { colors, fonts, radii, spacing } from "../design/tokens";
import { useI18n } from "../i18n/LocaleProvider";
import { formatRoastDateLocale } from "../lib/i18n/format";

const ROW_COVER = 44;

// Which coffee is this brew for? Opened by the Brews-tab "+" when the shelf holds more
// than one coffee; tapping a row is the whole interaction — it selects and moves on to
// the log form (no separate confirm). Rows speak the shelf's language (bag photo, roaster,
// serif name, brews and roast date) so the bag is recognised at a glance, most recently
// brewed first, as on Home.
export function CoffeePickerModal({ visible, coffees, onCancel, onSelect }: {
  visible: boolean;
  coffees: CoffeeWithStats[];
  onCancel: () => void;
  onSelect: (coffeeId: string) => void;
}) {
  const { t, tn, locale } = useI18n();
  return (
    <Modal transparent visible={visible} statusBarTranslucent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t("coffeePicker.closeA11y")} onPress={onCancel} />
        <View style={styles.card}>
          <AppText variant="labelSm" style={styles.kicker}>{t("coffeePicker.kicker")}</AppText>
          <AppText variant="headlineMd" style={styles.title}>{t("coffeePicker.title")}</AppText>
          <AppText variant="bodyMd" style={styles.blurb}>
            {t("coffeePicker.blurb")}
          </AppText>

          {/* One ruled list, not a stack of boxes inside the card. Scrolls once the shelf
              outgrows it; a short list just sits still. */}
          <View style={styles.listFrame}>
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false} bounces={false}>
              {coffees.map((c, i) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.roaster}, ${c.name}`}
                  onPress={() => onSelect(c.id)}
                  style={({ pressed }) => [styles.row, i > 0 && styles.rowRule, pressed && styles.rowPressed]}
                >
                  <CoverThumb photoUri={c.coverPhotoUri} size={ROW_COVER} />
                  <View style={styles.rowText}>
                    <AppText variant="labelSm" numberOfLines={1}>{c.roaster}</AppText>
                    <AppText style={styles.name} numberOfLines={2}>{c.name}</AppText>
                    <AppText variant="labelSm" style={styles.meta} numberOfLines={1}>
                      {tn("common.brewCount", c.brewCount)}
                      {c.roastDate ? ` · ${formatRoastDateLocale(c.roastDate, locale)}` : ""}
                    </AppText>
                  </View>
                  <Chevron direction="right" size={8} thickness={2} color={colors.outline} />
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <Pressable onPress={onCancel} hitSlop={8} style={styles.cancelBtn} accessibilityRole="button">
            <AppText variant="labelMd" style={styles.cancelText}>{t("common.cancel")}</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: "rgba(44,22,14,0.45)",
    alignItems: "center", justifyContent: "center", padding: spacing.container,
  },
  card: {
    alignSelf: "stretch", backgroundColor: colors.background, borderRadius: 18,
    borderWidth: 1, borderColor: colors.outlineVariant, padding: 22,
  },
  kicker: { color: colors.secondary },
  // Roomy line box so EB Garamond descenders aren't clipped on Android.
  title: { marginTop: 4, lineHeight: 34, includeFontPadding: false },
  blurb: { marginTop: 6, marginBottom: 16, color: colors.onSurfaceVariant },
  listFrame: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.base,
    overflow: "hidden",
  },
  // About four rows, so a longer shelf visibly continues below.
  list: { maxHeight: 330 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.gutter, paddingLeft: 12, paddingRight: 12, paddingVertical: 12 },
  rowRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outlineVariant },
  rowPressed: { backgroundColor: colors.surfaceLow },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: colors.onSurface, includeFontPadding: false, marginTop: 2 },
  // Tracked tighter than the label default: it reads as a line of facts, and the date
  // must fit beside the brew count in the modal's narrower column.
  meta: { marginTop: 3, color: colors.outline, letterSpacing: 0.2 },
  cancelBtn: { alignSelf: "center", marginTop: 16, padding: 4 },
  cancelText: { color: colors.onSurfaceVariant },
});
