import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { AppText } from "./AppText";
import { RatingChip, UnratedChip, RATING_CHIP_HEIGHT } from "./RatingChip";
import { useI18n } from "../../i18n/LocaleProvider";
import { colors, fonts, radii, spacing, tightHeadline } from "../../design/tokens";

export type RoasterCardProps = {
  name: string;
  location?: string | null;
  coffeeCount: number;
  brewCount: number;
  avg: number | null;
  /** A photo from this roaster's newest photographed bag; null shows the initial. */
  photoUri?: string | null;
  onPress: () => void;
};

const COVER_SIZE = 48;

// The roaster's face: its own picture or one of its bags when any was photographed,
// otherwise its initial set in the display serif, the same letterform as the name beside it.
// Also fronts the roaster picker in the coffee form, at a smaller size.
export function RoasterCover({ name, photoUri, size = COVER_SIZE }: { name: string; photoUri?: string | null; size?: number }) {
  const letter = size * 0.54;
  return (
    <View style={[styles.cover, { width: size, height: size }]}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.coverImage} resizeMode="cover" />
      ) : (
        <View style={styles.monogramTile}>
          <Text style={[styles.monogram, { fontSize: letter, lineHeight: letter * 1.23 }]} allowFontScaling={false}>
            {name.trim().charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
    </View>
  );
}

// The Roasters view of the shelf. Same anatomy as CoffeeCard (cover, quiet line, serif name,
// ruled meta row with the rating chip) so flipping the Home filter swaps content, not
// layout. Hairline border, no elevation: the list fades when the filter flips, and Android
// flickers elevation under an animated opacity.
export function RoasterCard({ name, location, coffeeCount, brewCount, avg, photoUri, onPress }: RoasterCardProps) {
  const { tn } = useI18n();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <RoasterCover name={name} photoUri={photoUri} />
        <View style={styles.textCol}>
          {location ? <AppText variant="labelSm" numberOfLines={1}>{location}</AppText> : null}
          <AppText variant="headlineMd" style={styles.name} numberOfLines={2}>{name}</AppText>
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.meta}>
        <AppText variant="labelMd" style={styles.metaText}>
          {`${tn("common.coffeeCount", coffeeCount)} · ${tn("common.brewCount", brewCount)}`}
        </AppText>
        {avg != null ? <RatingChip value={avg} /> : <UnratedChip />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: radii.base,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 16,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  topRow: { flexDirection: "row", alignItems: "center", gap: spacing.gutter },
  textCol: { flex: 1, minWidth: 0 },
  // Tight leading for a two-line name; tightHeadline keeps the descender room as padding.
  name: { marginTop: 5, ...tightHeadline.md },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant, marginVertical: 10 },
  meta: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    minHeight: RATING_CHIP_HEIGHT.md,
  },
  metaText: { letterSpacing: 0.5, flexShrink: 1 },
  cover: {
    borderRadius: radii.base,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
    backgroundColor: colors.surfaceLow,
  },
  coverImage: { width: "100%", height: "100%" },
  monogramTile: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceContainer },
  // Fixed size (no font scaling): the tile is a fixed square, and the letter is its art.
  monogram: { fontFamily: fonts.display, color: colors.secondary, includeFontPadding: false },
});
