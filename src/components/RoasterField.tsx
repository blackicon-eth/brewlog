import React, { useEffect, useMemo, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, TextField } from "./ui";
import { RoasterCover } from "./ui/RoasterCard";
import type { RoasterWithStats } from "../db/roasters";
import { matchRoasters, roasterKey, tidyRoasterName } from "../lib/roasterName";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, fonts, radii, shadows, spacing } from "../design/tokens";

const ROW_HEIGHT = 56;
const VISIBLE_ROWS = 4;
const ROW_COVER = 36;

// What the coffee is filed under once the user picks from the dropdown: an existing roaster
// (its id) or a new one, named here and created only when the coffee is saved.
export type RoasterPick = { id: string; name: string } | { id: null; name: string };

// The coffee form's roaster. A name field whose typing opens a dropdown of the roasters it
// could mean (near misses included, so a typo finds the house it meant), with "Create «…»"
// pinned under them for a name no roaster has. Picking either turns the field into the
// roaster itself, with Change to go back to the field, prefilled. Left unpicked, the field
// is a plain name, which saving resolves to the roaster of that name or files as new.
export function RoasterField({ value, onChangeText, pick, onPick, roasters, onSearchFocus }: {
  value: string;
  onChangeText: (name: string) => void;
  pick: RoasterPick | null;
  onPick: (pick: RoasterPick | null) => void;
  roasters: RoasterWithStats[]; // most relevant first; the caller decides the order
  onSearchFocus?: () => void; // the caller scrolls the dropdown into view above the keyboard
}) {
  const { t, tn } = useI18n();
  const label = t("coffeeForm.roasterLabel");
  const [open, setOpen] = useState(false);
  // Change swaps the roaster back for the field: that field takes the focus, while one
  // that's simply there (a blank form, the assistant's unmatched name) doesn't.
  const [focusField, setFocusField] = useState(false);

  // Back-button keyboard dismissal doesn't blur the field on Android; close with it.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidHide", () => setOpen(false));
    return () => sub.remove();
  }, []);

  const typed = tidyRoasterName(value);
  const matches = useMemo(() => (typed === "" ? [] : matchRoasters(typed, roasters)), [typed, roasters]);
  const canCreate = typed !== "" && !roasters.some((r) => roasterKey(r.name) === roasterKey(typed));
  const shown = open && (matches.length > 0 || canCreate);

  function choose(next: RoasterPick) {
    setOpen(false);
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
        <View style={styles.labelRow}>
          <AppText variant="labelMd">{label}</AppText>
          <View style={styles.dot} />
        </View>
        {/* Same paper and hairline as the field it replaces, so picking reads as the field
            settling on a value; a roaster that doesn't exist yet stays dashed until saved. */}
        <View style={[styles.picked, pick.id == null && styles.pickedNew]}>
          {/* A new roaster has no bags yet, so no photo: its initial, like any bare roaster. */}
          <RoasterCover name={pick.name} photoUri={known?.coverPhotoUri} size={ROW_COVER} />
          <View style={styles.rowText}>
            <AppText style={styles.name} numberOfLines={2}>{pick.name}</AppText>
            <AppText variant="labelSm" numberOfLines={1}>
              {pick.id == null ? t("coffeeForm.roasterNewMeta") : known ? metaFor(known) : ""}
            </AppText>
          </View>
          <Pressable
            onPress={() => { onChangeText(pick.name); setFocusField(true); setOpen(true); onPick(null); }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t("coffeeForm.roasterChangeA11y", { name: pick.name })}
            style={({ pressed }) => [styles.changeBtn, pressed && styles.changePressed]}
          >
            <AppText variant="labelMd" style={styles.change}>{t("coffeeForm.roasterChange")}</AppText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        value={value}
        onChangeText={(text) => { onChangeText(text); setOpen(true); }}
        placeholder={t("coffeeForm.roasterPlaceholder")}
        required
        autoCapitalize="words"
        // A roaster's name is a proper noun: autocorrect "fixes" Gardelli into Bardelli.
        autoCorrect={false}
        autoFocus={focusField}
        onFocus={onSearchFocus}
        onBlur={() => setOpen(false)}
        style={shown ? styles.fieldOpen : styles.fieldClosed}
      />
      {shown ? (
        <View style={styles.dropdown}>
          {/* The create row is pinned under the list, so the whole menu stays about four
              rows tall and the way to a new roaster never scrolls out of reach. */}
          <ScrollView
            style={{ maxHeight: ROW_HEIGHT * (canCreate ? VISIBLE_ROWS - 1 : VISIBLE_ROWS) }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {matches.map((r, i) => (
              <Pressable
                key={r.id}
                onPress={() => choose({ id: r.id, name: r.name })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, i > 0 && styles.rowRule, pressed && styles.rowPressed]}
              >
                <RoasterCover name={r.name} photoUri={r.coverPhotoUri} size={ROW_COVER} />
                <View style={styles.rowText}>
                  <AppText style={styles.name} numberOfLines={1}>{r.name}</AppText>
                  <AppText variant="labelSm" numberOfLines={1}>{metaFor(r)}</AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
          {canCreate ? (
            <Pressable
              onPress={() => choose({ id: null, name: typed })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, matches.length > 0 && styles.rowRule, pressed && styles.rowPressed]}
            >
              <View style={styles.plusCover}>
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

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.stack },
  // The TextField brings its own bottom margin; the wrapper owns the gap instead.
  fieldClosed: { marginBottom: 0 },
  fieldOpen: { marginBottom: 6 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  dot: { width: 5, height: 5, borderRadius: 999, backgroundColor: colors.tertiary },
  picked: {
    flexDirection: "row", alignItems: "center", gap: spacing.gutter,
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.base,
    paddingLeft: 12, paddingRight: 6, paddingVertical: 10,
  },
  pickedNew: { borderStyle: "dashed", borderColor: colors.outline },
  changeBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: radii.full },
  changePressed: { backgroundColor: colors.surfaceLow },
  change: { color: colors.primary },
  // Lifted off the page like a menu: it hangs under the field it answers.
  dropdown: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radii.base,
    overflow: "hidden",
    ...shadows.card,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.gutter, paddingHorizontal: 12, height: ROW_HEIGHT },
  rowRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outlineVariant },
  rowPressed: { backgroundColor: colors.surfaceLow },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, color: colors.onSurface, includeFontPadding: false },
  create: { color: colors.primary },
  plusCover: {
    width: ROW_COVER, height: ROW_COVER, alignItems: "center", justifyContent: "center",
    borderRadius: radii.base, borderWidth: 1, borderStyle: "dashed", borderColor: colors.primary,
  },
  plusH: { position: "absolute", width: 14, height: 2, borderRadius: 1, backgroundColor: colors.primary },
  plusV: { position: "absolute", width: 2, height: 14, borderRadius: 1, backgroundColor: colors.primary },
});
