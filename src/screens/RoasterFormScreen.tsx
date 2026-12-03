import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { getDb } from "../db/database";
import {
  getRoaster, createRoaster, updateRoaster, deleteRoaster, countCoffeesForRoaster, RoasterNameTakenError,
} from "../db/roasters";
import { makeId } from "../lib/ids";
import { tidyRoasterName } from "../lib/roasterName";
import { AppText, TextField, PillButton, Chevron, TrashIcon, useAppModal } from "../components/ui";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, radii, spacing, screenTopGap } from "../design/tokens";

type Nav = NativeStackNavigationProp<RootStackParamList, "RoasterForm">;
type Rt = RouteProp<RootStackParamList, "RoasterForm">;

// New roaster / edit roaster. A rename reaches every coffee of theirs (updateRoaster keeps
// the coffees' copy of the name in step). Delete is offered only in edit mode, and only goes
// through once the roaster holds no coffees.
export function RoasterFormScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<Rt>();
  const modal = useAppModal();
  const { t, tn } = useI18n();
  const editingId = params?.roasterId;

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [createdAt, setCreatedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!editingId) return;
    (async () => {
      try {
        const r = await getRoaster(await getDb(), editingId);
        if (!r) {
          modal.alert(t("roasterForm.openErrorTitle"), t("roasterDetail.notFound"));
          nav.goBack();
          return;
        }
        setName(r.name); setLocation(r.location ?? ""); setWebsite(r.website ?? "");
        setNotes(r.notes ?? ""); setCreatedAt(r.createdAt);
      } catch (e: any) {
        modal.alert(t("roasterForm.openErrorTitle"), String(e?.message ?? e));
        nav.goBack();
      }
    })();
  }, [editingId]);

  async function onSave() {
    const tidy = tidyRoasterName(name);
    if (!tidy) { modal.alert(t("roasterForm.missingTitle"), t("roasterForm.missingBody")); return; }
    const roaster = {
      id: editingId ?? makeId(), name: tidy,
      location: location.trim() || null, website: website.trim() || null, notes: notes.trim() || null,
      createdAt: createdAt ?? Date.now(),
    };
    try {
      const db = await getDb();
      if (editingId) await updateRoaster(db, roaster); else await createRoaster(db, roaster);
      if (editingId) nav.goBack();
      else nav.replace("RoasterDetail", { roasterId: roaster.id });
    } catch (e: any) {
      if (e instanceof RoasterNameTakenError) {
        modal.alert(t("roasterForm.nameTakenTitle"), t("roasterForm.nameTakenBody", { name: tidy }));
        return;
      }
      modal.alert(t("roasterForm.saveErrorTitle"), String(e?.message ?? e));
    }
  }

  async function onDelete() {
    if (!editingId) return;
    try {
      const db = await getDb();
      const held = await countCoffeesForRoaster(db, editingId);
      if (held > 0) {
        modal.alert(t("roasterForm.inUseTitle"), tn("roasterForm.inUseBody", held));
        return;
      }
      const ok = await modal.confirm({
        title: t("roasterForm.deleteConfirmTitle"),
        message: t("roasterForm.deleteConfirmMessage"),
        confirmLabel: t("common.delete"),
        destructive: true,
      });
      if (!ok) return;
      await deleteRoaster(db, editingId);
      nav.navigate("Main");
    } catch (e: any) {
      modal.alert(t("roasterForm.deleteErrorTitle"), String(e?.message ?? e));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + screenTopGap, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => nav.goBack()} hitSlop={10} style={styles.backBtn} accessibilityRole="button" accessibilityLabel={t("common.back")}>
            <Chevron direction="left" size={12} thickness={2.5} color={colors.onSurface} />
          </Pressable>
          {editingId ? (
            <Pressable
              onPress={onDelete}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("roasterForm.deleteA11y")}
              style={({ pressed }) => [styles.deleteBtn, pressed && styles.deletePressed]}
            >
              <TrashIcon size={16} color={colors.tertiary} thickness={1.6} />
              <AppText variant="labelMd" style={styles.deleteText}>{t("common.delete")}</AppText>
            </Pressable>
          ) : null}
        </View>
        <AppText variant="headlineLg" style={styles.title}>
          {editingId ? t("roasterForm.editTitle") : t("roasterForm.newTitle")}
        </AppText>

        <AppText variant="labelSm" style={styles.section}>{t("roasterForm.roasterSection")}</AppText>
        <TextField label={t("roasterForm.nameLabel")} value={name} onChangeText={setName} placeholder={t("roasterForm.namePlaceholder")} required autoCapitalize="words" />
        <TextField label={t("roasterForm.locationLabel")} value={location} onChangeText={setLocation} placeholder={t("roasterForm.locationPlaceholder")} autoCapitalize="words" />
        <TextField label={t("roasterForm.websiteLabel")} value={website} onChangeText={setWebsite} placeholder={t("roasterForm.websitePlaceholder")} autoCapitalize="none" keyboardType="url" />

        <AppText variant="labelSm" style={styles.section}>{t("roasterForm.notesSection")}</AppText>
        <TextField value={notes} onChangeText={setNotes} multiline placeholder={t("roasterForm.notesPlaceholder")} />

        <View style={styles.actions}>
          <PillButton label={editingId ? t("roasterForm.saveEdit") : t("roasterForm.saveNew")} onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.container },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  backBtn: { height: 34, justifyContent: "center" },
  // Ghost trash + "Delete" pill, top-right (edit mode only): the coffee form's language.
  deleteBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: radii.full, borderWidth: 1, borderColor: colors.outlineVariant,
    paddingLeft: 12, paddingRight: 14, paddingVertical: 7,
  },
  deletePressed: { opacity: 0.55, backgroundColor: "rgba(171,11,24,0.08)" },
  deleteText: { color: colors.tertiary },
  // Roomy line box so EB Garamond descenders aren't clipped on Android.
  title: { marginTop: 6, lineHeight: 44, includeFontPadding: false },
  section: { marginTop: spacing.section, marginBottom: spacing.gutter },
  actions: { marginTop: spacing.section },
});
