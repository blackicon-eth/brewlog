import React, { useEffect, useMemo, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, TextField } from "./ui";
import { RoasterCover } from "./ui/RoasterCard";
import type { RoasterWithStats } from "../db/roasters";
import { matchRoasters, roasterKey } from "../lib/roasterName";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, fonts, radii, shadows, spacing } from "../design/tokens";

const ROW_HEIGHT = 56;
const VISIBLE_ROWS = 4;
const ROW_COVER = 36;

// The coffee form's roaster: a plain name field. Typing opens a dropdown of the ledger's
// roasters that could be meant, near misses included so a typo finds the house it meant;
// tapping one fills the name and closes it, as do leaving the field and hiding the
// keyboard. A name that matches no roaster needs nothing more: saving files it as a new
// roaster (the data layer resolves the name, exact matches to the existing one).
export function RoasterField({ value, onChangeText, roasters, onSearchFocus }: {
  value: string;
  onChangeText: (name: string) => void;
  roasters: RoasterWithStats[]; // most relevant first; the caller decides the order
  onSearchFocus?: () => void; // the caller scrolls the dropdown into view above the keyboard
}) {
  const { t, tn } = useI18n();
  const [open, setOpen] = useState(false);

  // Back-button keyboard dismissal doesn't blur the field on Android; close with it.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidHide", () => setOpen(false));
    return () => sub.remove();
  }, []);

  const typed = roasterKey(value);
  const matches = useMemo(() => (typed === "" ? [] : matchRoasters(value, roasters)), [typed, value, roasters]);
  // Nothing to offer once the name is exactly the only roaster it matches.
  const settled = matches.length === 1 && roasterKey(matches[0].name) === typed;
  const shown = open && matches.length > 0 && !settled;

  function choose(r: RoasterWithStats) {
    onChangeText(r.name);
    setOpen(false);
    Keyboard.dismiss();
  }

  return (
    <View style={styles.wrap}>
      <TextField
        label={t("coffeeForm.roasterLabel")}
        value={value}
        onChangeText={(text) => { onChangeText(text); setOpen(true); }}
        placeholder={t("coffeeForm.roasterPlaceholder")}
        required
        autoCapitalize="words"
        // A roaster's name is a proper noun: autocorrect "fixes" Gardelli into Bardelli.
        autoCorrect={false}
        onFocus={onSearchFocus}
        onBlur={() => setOpen(false)}
        style={shown ? styles.fieldOpen : styles.fieldClosed}
      />
      {shown ? (
        <View style={styles.dropdown}>
          <ScrollView
            style={{ maxHeight: ROW_HEIGHT * VISIBLE_ROWS }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={matches.length > VISIBLE_ROWS}
          >
            {matches.map((r, i) => (
              <Pressable
                key={r.id}
                onPress={() => choose(r)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, i > 0 && styles.rowRule, pressed && styles.rowPressed]}
              >
                <RoasterCover name={r.name} photoUri={r.coverPhotoUri} size={ROW_COVER} />
                <View style={styles.rowText}>
                  <AppText style={styles.name} numberOfLines={1}>{r.name}</AppText>
                  <AppText variant="labelSm" numberOfLines={1}>
                    {r.location ? `${tn("common.coffeeCount", r.coffeeCount)} · ${r.location}` : tn("common.coffeeCount", r.coffeeCount)}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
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
  // Lifted off the page like a menu: it hangs under the field it answers, over the form.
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
});
