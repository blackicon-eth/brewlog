import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, TextField } from "./ui";
import type { Roaster } from "../models/types";
import { roasterKey } from "../lib/roasterName";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, radii, spacing } from "../design/tokens";

const MAX_SUGGESTIONS = 6;

// The coffee form's roaster: still a plain text field (typing and the assistant's intake
// both just fill it), with the ledger's roasters offered right under it as one-tap picks,
// narrowed as you type. A name that matches no roaster gets a quiet note that saving files
// it as a new one, so the user knows a roaster will appear on the shelf.
export function RoasterField({ value, onChangeText, roasters }: {
  value: string;
  onChangeText: (name: string) => void;
  roasters: Roaster[]; // most relevant first; the caller decides the order
}) {
  const { t } = useI18n();
  const typed = roasterKey(value);
  const exact = typed !== "" && roasters.some((r) => roasterKey(r.name) === typed);
  const picks = useMemo(
    () => (exact ? [] : roasters.filter((r) => roasterKey(r.name).includes(typed)).slice(0, MAX_SUGGESTIONS)),
    [roasters, typed, exact],
  );
  const isNew = typed !== "" && !exact;
  const extras = picks.length > 0 || isNew;

  return (
    // The field keeps its own bottom spacing when it stands alone; with picks or the note
    // below, those carry the gap to the next field instead.
    <View style={extras ? styles.wrapExtras : undefined}>
      <TextField
        label={t("coffeeForm.roasterLabel")}
        value={value}
        onChangeText={onChangeText}
        placeholder={t("coffeeForm.roasterPlaceholder")}
        required
        autoCapitalize="words"
        style={extras ? styles.fieldTight : undefined}
      />
      {picks.length > 0 ? (
        <View style={styles.picks}>
          {picks.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => onChangeText(r.name)}
              hitSlop={6}
              accessibilityRole="button"
              style={({ pressed }) => [styles.pick, pressed && styles.pickPressed]}
            >
              <AppText variant="labelMd" style={styles.pickText} numberOfLines={1}>{r.name}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
      {isNew ? (
        <AppText variant="bodyMd" style={styles.note}>{t("coffeeForm.roasterNew")}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapExtras: { marginBottom: spacing.stack },
  fieldTight: { marginBottom: 10 },
  picks: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pick: {
    maxWidth: "100%",
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pickPressed: { borderColor: colors.primary, backgroundColor: "rgba(0,74,198,0.06)" },
  pickText: { color: colors.onSurfaceVariant },
  note: { marginTop: 10, color: colors.secondary },
});
