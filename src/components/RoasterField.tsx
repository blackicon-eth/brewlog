import React, { useMemo, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { AppText, TextField } from "./ui";
import { RoasterCover } from "./ui/RoasterCard";
import type { RoasterWithStats } from "../db/roasters";
import { matchRoasters, roasterKey, tidyRoasterName } from "../lib/roasterName";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, fonts, radii, spacing } from "../design/tokens";

const MAX_ROWS = 5;
const ROW_COVER = 36;

// What the coffee is filed under: an existing roaster (its id) or a new one, named here
// and created only when the coffee is saved, so backing out of the form leaves nothing.
export type RoasterPick = { id: string; name: string } | { id: null; name: string };

// The coffee form's roaster. Unpicked, it's a search: type and the ledger's roasters narrow
// below, near misses included so a typo finds the house it meant, with "Create «…»" last
// for a name that matches none exactly. Picked, it's the roaster itself (face, name, how
// many bags) with Change to search again.
export function RoasterField({ query, onQueryChange, pick, onPick, roasters, onSearchFocus }: {
  query: string;
  onQueryChange: (text: string) => void;
  pick: RoasterPick | null;
  onPick: (pick: RoasterPick | null) => void;
  roasters: RoasterWithStats[]; // most relevant first; the caller decides the order
  onSearchFocus?: () => void; // the caller scrolls the matches into view above the keyboard
}) {
  const { t, tn } = useI18n();
  const label = t("coffeeForm.roasterLabel");
  // Change swaps the picked roaster back for the search box: that box takes the focus,
  // while one that's simply there (a blank form, the assistant's unmatched name) doesn't.
  const [focusSearch, setFocusSearch] = useState(false);

  const matches = useMemo(() => matchRoasters(query, roasters).slice(0, MAX_ROWS), [query, roasters]);
  const typed = tidyRoasterName(query);
  const canCreate = typed !== "" && !roasters.some((r) => roasterKey(r.name) === roasterKey(typed));

  function choose(next: RoasterPick) {
    Keyboard.dismiss();
    onPick(next);
  }

  function metaFor(r: RoasterWithStats): string {
    const count = tn("common.coffeeCount", r.coffeeCount);
    return r.location ? `${count} · ${r.location}` : count;
  }

  if (pick) {
    const known = pick.id ? roasters.find((r) => r.id === pick.id) : undefined;
    return (
      <View style={styles.wrap}>
        <FieldLabel text={label} />
        <Pressable
          onPress={() => { onQueryChange(pick.name); setFocusSearch(true); onPick(null); }}
          accessibilityRole="button"
          accessibilityLabel={t("coffeeForm.roasterChangeA11y", { name: pick.name })}
          style={({ pressed }) => [styles.picked, pick.id == null && styles.pickedNew, pressed && styles.pressed]}
        >
          {/* A new roaster has no bags yet, so no photo: its initial, like any bare roaster. */}
          <RoasterCover name={pick.name} photoUri={known?.coverPhotoUri} size={ROW_COVER} />
          <View style={styles.rowText}>
            <AppText style={styles.name} numberOfLines={2}>{pick.name}</AppText>
            <AppText variant="labelSm" numberOfLines={1}>
              {pick.id == null ? t("coffeeForm.roasterNewMeta") : known ? metaFor(known) : ""}
            </AppText>
          </View>
          <AppText variant="labelMd" style={styles.change}>{t("coffeeForm.roasterChange")}</AppText>
        </Pressable>
      </View>
    );
  }

  const listed = matches.length > 0 || canCreate;
  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        value={query}
        onChangeText={onQueryChange}
        placeholder={t("coffeeForm.roasterPlaceholder")}
        required
        autoCapitalize="words"
        autoFocus={focusSearch}
        onFocus={onSearchFocus}
        // A roaster's name is a proper noun: autocorrect "fixes" Gardelli into Bardelli.
        autoCorrect={false}
        style={listed ? styles.fieldTight : styles.fieldAlone}
      />
      {listed ? (
        <View style={styles.list}>
          {matches.map((r, i) => (
            <Pressable
              key={r.id}
              onPress={() => choose({ id: r.id, name: r.name })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, i > 0 && styles.rowRule, pressed && styles.rowPressed]}
            >
              <RoasterCover name={r.name} photoUri={r.coverPhotoUri} size={ROW_COVER} />
              <View style={styles.rowText}>
                <AppText style={styles.name} numberOfLines={2}>{r.name}</AppText>
                <AppText variant="labelSm" numberOfLines={1}>{metaFor(r)}</AppText>
              </View>
            </Pressable>
          ))}
          {canCreate ? (
            <Pressable
              onPress={() => choose({ id: null, name: typed })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, matches.length > 0 && styles.rowRule, pressed && styles.rowPressed]}
            >
              <View style={[styles.newCover, styles.plusCover, { width: ROW_COVER, height: ROW_COVER }]}>
                <View style={styles.plusH} />
                <View style={styles.plusV} />
              </View>
              <AppText style={[styles.name, styles.create]} numberOfLines={1}>
                {t("coffeeForm.roasterCreate", { name: typed })}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function FieldLabel({ text }: { text: string }) {
  return (
    <View style={styles.labelRow}>
      <AppText variant="labelMd">{text}</AppText>
      <View style={styles.dot} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.stack },
  // The TextField brings its own bottom margin; the wrapper owns the gap instead.
  fieldAlone: { marginBottom: 0 },
  fieldTight: { marginBottom: 8 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  dot: { width: 5, height: 5, borderRadius: 999, backgroundColor: colors.tertiary },
  // Same paper and hairline as the text field it replaces, so picking reads as the field
  // settling on a value, not as a new card arriving.
  picked: {
    flexDirection: "row", alignItems: "center", gap: spacing.gutter,
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.base,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  // A roaster that doesn't exist yet: dashed, until saving files it.
  pickedNew: { borderStyle: "dashed", borderColor: colors.outline },
  pressed: { opacity: 0.85 },
  list: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.base,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.gutter, paddingHorizontal: 12, paddingVertical: 9, minHeight: 56 },
  rowRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outlineVariant },
  rowPressed: { backgroundColor: colors.surfaceLow },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, color: colors.onSurface, includeFontPadding: false },
  change: { color: colors.primary },
  create: { color: colors.primary },
  newCover: {
    borderRadius: radii.base, borderWidth: 1, borderStyle: "dashed", borderColor: colors.outline,
  },
  plusCover: { alignItems: "center", justifyContent: "center", borderColor: colors.primary },
  plusH: { position: "absolute", width: 14, height: 2, borderRadius: 1, backgroundColor: colors.primary },
  plusV: { position: "absolute", width: 2, height: 14, borderRadius: 1, backgroundColor: colors.primary },
});
