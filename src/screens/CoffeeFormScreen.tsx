import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { getDb } from "../db/database";
import { getCoffee, createCoffee, updateCoffee, deleteCoffee, setCoffeeArchived } from "../db/coffees";
import { listPhotosForCoffee, createCoffeePhoto, deleteCoffeePhoto, updateCoffeePhotoPosition, countPhotosByUri } from "../db/coffeePhotos";
import { getRoaster, listRoastersWithStats, type RoasterWithStats } from "../db/roasters";
import { roasterKey } from "../lib/roasterName";
import * as photoStore from "../media/photoStore";
import { makeId } from "../lib/ids";
import { AppText, TextField, PillButton, NaturalLanguageIntake, Chevron, TrashIcon, ArchiveIcon, PhotoTile, AddPhotoTile, useAppModal } from "../components/ui";
import { RoasterField, type RoasterPick } from "../components/RoasterField";
import { buildCoffeeIntakePrompt, parseCoffeeIntake, type CoffeeIntake } from "../qvac/intake";
import { useQvac } from "../qvac/QvacProvider";
import { useI18n } from "../i18n/LocaleProvider";
import { colors, radii, spacing, screenTopGap } from "../design/tokens";

type Nav = NativeStackNavigationProp<RootStackParamList, "CoffeeForm">;
type Rt = RouteProp<RootStackParamList, "CoffeeForm">;

export function CoffeeFormScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<Rt>();
  const modal = useAppModal();
  const { aiEnabled } = useQvac();
  const { t } = useI18n();
  const editingId = params?.coffeeId;
  // Clone mode: the form behaves as "new coffee" but opens prefilled from a source bag
  // (everything but the roast date; photos referenced, not copied).
  const cloneFromId = params?.cloneFrom;
  // The freeform intake box only exists when the assistant is on — with it off, a new
  // log must open straight on the manual form (the intake renders null and would leave
  // the page empty forever). A clone is also prefilled, so it skips the intake too.
  const [revealed, setRevealed] = useState(!!editingId || !!cloneFromId || !aiEnabled);

  // The roaster box's search text, and what it settled on: nothing yet, an existing roaster,
  // or a new name the save will file.
  const [roasterQuery, setRoasterQuery] = useState("");
  const [roasterPick, setRoasterPick] = useState<RoasterPick | null>(null);
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [process, setProcess] = useState("");
  const [roastLevel, setRoastLevel] = useState("");
  const [roastDate, setRoastDate] = useState("");
  const [notes, setNotes] = useState("");
  const [archived, setArchived] = useState(false);
  const [createdAt, setCreatedAt] = useState<number | null>(null);

  // Stable coffee id, generated once — so gallery photos file under a known id even
  // before a brand-new coffee is first saved.
  const coffeeIdRef = useRef(editingId ?? makeId());
  // `shared` marks a clone's photo: the row id is fresh (generated at prefill) but the
  // file belongs to the source coffee — never delete it from this form.
  const [photos, setPhotos] = useState<{ id: string; uri: string; persisted: boolean; shared?: boolean }[]>([]);
  const removedRef = useRef<{ id: string; uri: string }[]>([]);
  const savedRef = useRef(false);
  const photosRef = useRef(photos);
  const pickingRef = useRef(false);
  // The roaster search lists its matches under the box, where the keyboard would cover
  // them: focusing it scrolls the form so the section opens the screen, list in view.
  // A blank form is barely taller than the screen, so there's room to scroll only once
  // the keyboard has shrunk the view: the scroll waits for that resize (onLayout below),
  // with a direct try for when the keyboard was already up.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const roasterYRef = useRef(0);
  const revealPendingRef = useRef(false);
  function scrollToRoaster() {
    const sectionHead = 44; // "The bean" label above the field, plus air under the status bar
    scrollRef.current?.scrollTo({ y: Math.max(0, roasterYRef.current - insets.top - sectionHead), animated: true });
  }
  function revealRoasterList() {
    scrollToRoaster();
    revealPendingRef.current = true;
    setTimeout(() => { revealPendingRef.current = false; }, 1000);
  }

  // The ledger's roasters for the roaster picker, most recently brewed first.
  const [roasters, setRoasters] = useState<RoasterWithStats[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const db = await getDb();
        setRoasters(await listRoastersWithStats(db));
        // Opened from a roaster's page: the new bag starts out filed under that roaster.
        if (params?.roasterId && !editingId && !cloneFromId) {
          const r = await getRoaster(db, params.roasterId);
          if (r) setRoasterPick({ id: r.id, name: r.name });
        }
      } catch {
        // The picker is a convenience: without the list, "Create" still files a typed name.
      }
    })();
  }, []);

  useEffect(() => {
    const sourceId = editingId ?? cloneFromId;
    if (!sourceId) return;
    (async () => {
      try {
        const db = await getDb();
        const c = await getCoffee(db, sourceId);
        if (!c) {
          modal.alert(t("coffeeForm.openErrorTitle"), t("coffeeForm.openErrorBody"));
          nav.goBack();
          return;
        }
        setRoasterPick({ id: c.roasterId ?? null, name: c.roaster }); setName(c.name); setOrigin(c.origin ?? "");
        setProcess(c.process ?? ""); setRoastLevel(c.roastLevel ?? "");
        setNotes(c.notes ?? "");
        if (editingId) {
          setRoastDate(c.roastDate ?? "");
          setArchived(!!c.archived); setCreatedAt(c.createdAt);
          setPhotos((await listPhotosForCoffee(db, sourceId)).map((p) => ({ id: p.id, uri: p.uri, persisted: true })));
        } else {
          // Clone: the roast date stays blank — that's what makes the bag a new lot.
          // Photos are re-referenced (fresh row ids, same files), not copied.
          setPhotos((await listPhotosForCoffee(db, sourceId)).map((p) => ({ id: makeId(), uri: p.uri, persisted: false, shared: true })));
        }
      } catch (e: any) {
        modal.alert(t("coffeeForm.openErrorTitle"), String(e?.message ?? e));
        nav.goBack();
      }
    })();
  }, [editingId, cloneFromId]);

  // Keep a ref mirror of photos so the unmount-only cleanup below can read the latest
  // value without re-running (and re-deleting in-use files) on every photos change.
  useEffect(() => { photosRef.current = photos; }, [photos]);

  // Cleanup for photos that were picked but never saved (form abandoned): the file was
  // written to disk on pick, so it must be reclaimed if the coffee row never lands.
  // Shared (clone) photos are skipped — their files belong to the source coffee.
  // Deps: [] — this must only fire at true unmount, not on every photos change, or a
  // just-picked (not-yet-persisted) photo gets deleted the moment a second one is added.
  useEffect(() => () => {
    if (savedRef.current) return;
    for (const p of photosRef.current) if (!p.persisted && !p.shared) photoStore.deletePhotoFile(p.uri);
  }, []);

  async function onAddPhoto() {
    if (photos.length >= photoStore.MAX_PHOTOS) return;
    if (pickingRef.current) return;
    const choice = await modal.choose({
      title: t("coffeeForm.addPhotoModalTitle"),
      options: [
        { key: "camera", label: t("coffeeForm.takePhoto") },
        { key: "gallery", label: t("coffeeForm.chooseFromGallery") },
      ],
    });
    if (!choice) return;
    pickingRef.current = true;
    try {
      if (choice === "camera") {
        const r = await photoStore.takePhoto();
        if (r === "denied") {
          await modal.alert(t("coffeeForm.cameraDeniedTitle"), t("coffeeForm.cameraDeniedBody"));
          return;
        }
        if (r) setPhotos((prev) => [...prev, { id: r.id, uri: r.uri, persisted: false }]);
      } else {
        const remaining = photoStore.MAX_PHOTOS - photos.length;
        const picked = await photoStore.pickFromGallery(remaining);
        if (picked.length) {
          setPhotos((prev) => [...prev, ...picked.map((p) => ({ id: p.id, uri: p.uri, persisted: false }))]);
        }
      }
    } finally {
      pickingRef.current = false;
    }
  }

  function onRemovePhoto(photoId: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (!target) return prev;
      // Persisted rows are deleted on save (files ref-counted then); fresh picks lose
      // their file now; shared clone photos just leave the list — the file isn't ours.
      if (target.persisted) removedRef.current.push({ id: target.id, uri: target.uri });
      else if (!target.shared) photoStore.deletePhotoFile(target.uri);
      return prev.filter((p) => p.id !== photoId);
    });
  }

  function applyParsed(p: CoffeeIntake) {
    // A name the ledger already knows is picked outright; any other waits in the search
    // box with its near matches below, for the user to pick one or create it.
    if (p.roaster) {
      const known = roasters.find((r) => roasterKey(r.name) === roasterKey(p.roaster!));
      if (known) { setRoasterPick({ id: known.id, name: known.name }); }
      else { setRoasterPick(null); setRoasterQuery(p.roaster); }
    }
    if (p.name) setName(p.name);
    if (p.origin) setOrigin(p.origin);
    if (p.process) setProcess(p.process);
    if (p.roastLevel) setRoastLevel(p.roastLevel);
    if (p.roastDate) setRoastDate(p.roastDate);
    if (p.notes) setNotes(p.notes);
    setRevealed(true);
  }

  async function onSave() {
    if (!roasterPick && roasterQuery.trim()) {
      modal.alert(t("coffeeForm.roasterUnpickedTitle"), t("coffeeForm.roasterUnpickedBody", { name: roasterQuery.trim() }));
      return;
    }
    if (!roasterPick || !name.trim()) { modal.alert(t("coffeeForm.missingTitle"), t("coffeeForm.missingBody")); return; }
    try {
      const db = await getDb();
      const coffee = {
        id: coffeeIdRef.current,
        roaster: roasterPick.name, roasterId: roasterPick.id ?? undefined, name: name.trim(),
        origin: origin.trim() || null, process: process.trim() || null,
        roastLevel: roastLevel.trim() || null, roastDate: roastDate.trim() || null,
        notes: notes.trim() || null, archived, createdAt: createdAt ?? Date.now(),
      };
      await db.execAsync("BEGIN");
      try {
        if (editingId) await updateCoffee(db, coffee); else await createCoffee(db, coffee);

        for (const r of removedRef.current) await deleteCoffeePhoto(db, r.id);
        for (let i = 0; i < photos.length; i++) {
          const p = photos[i];
          if (!p.persisted) {
            await createCoffeePhoto(db, { id: p.id, coffeeId: coffeeIdRef.current, uri: p.uri, position: i, createdAt: Date.now() });
          } else {
            await updateCoffeePhotoPosition(db, p.id, i);
          }
        }
        await db.execAsync("COMMIT");
      } catch (e) {
        await db.execAsync("ROLLBACK");
        throw e;
      }

      // Files are only reclaimed after the transaction commits — deleting them earlier
      // (or leaving savedRef true before commit) would leave orphaned files or a
      // disabled unmount cleanup if the writes above rolled back. And only when no row
      // still points at the file — a clone's rows share the same URIs.
      savedRef.current = true;
      for (const r of removedRef.current) {
        if ((await countPhotosByUri(db, r.uri)) === 0) photoStore.deletePhotoFile(r.uri);
      }

      nav.goBack();
    } catch (e: any) {
      modal.alert(t("coffeeForm.saveErrorTitle"), String(e?.message ?? e));
    }
  }

  async function onDelete() {
    if (!editingId) return;
    const ok = await modal.confirm({
      title: t("coffeeForm.deleteConfirmTitle"),
      message: t("coffeeForm.deleteConfirmMessage"),
      confirmLabel: t("common.delete"),
      destructive: true,
    });
    if (!ok) return;
    try {
      const db = await getDb();
      const existing = await listPhotosForCoffee(db, editingId);
      await deleteCoffee(db, editingId);
      // The delete cascaded this coffee's photo rows; a file goes only when no other
      // coffee (a clone) still references it.
      for (const p of existing) {
        if ((await countPhotosByUri(db, p.uri)) === 0) photoStore.deletePhotoFile(p.uri);
      }
      nav.navigate("Main");
    } catch (e: any) {
      modal.alert(t("coffeeForm.deleteErrorTitle"), String(e?.message ?? e));
    }
  }

  // Archive asks first (it changes where the coffee lives); restoring is immediate — it's
  // harmless and reversible. Either way the flag flips in place, no full save needed.
  async function onToggleArchive() {
    if (!editingId) return;
    if (archived) {
      try {
        await setCoffeeArchived(await getDb(), editingId, false);
        setArchived(false);
      } catch (e: any) {
        modal.alert(t("coffeeForm.restoreErrorTitle"), String(e?.message ?? e));
      }
      return;
    }
    const ok = await modal.confirm({
      title: t("coffeeForm.archiveConfirmTitle"),
      message: t("coffeeForm.archiveConfirmMessage"),
      confirmLabel: t("coffeeForm.archive"),
    });
    if (!ok) return;
    try {
      await setCoffeeArchived(await getDb(), editingId, true);
      setArchived(true);
    } catch (e: any) {
      modal.alert(t("coffeeForm.archiveErrorTitle"), String(e?.message ?? e));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="dark" />
      <ScrollView
        ref={scrollRef}
        onLayout={() => { if (revealPendingRef.current) { revealPendingRef.current = false; scrollToRoaster(); } }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + screenTopGap, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => nav.goBack()} hitSlop={10} style={styles.backBtn}>
            <Chevron direction="left" size={12} thickness={2.5} color={colors.onSurface} />
          </Pressable>
          {editingId ? (
            <View style={styles.headerActions}>
              <Pressable
                onPress={onToggleArchive}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={archived ? t("coffeeForm.a11y.unarchiveCoffee") : t("coffeeForm.a11y.archiveCoffee")}
                style={({ pressed }) => [styles.archiveBtn, pressed && styles.archivePressed]}
              >
                <ArchiveIcon size={15} color={colors.onSurfaceVariant} thickness={1.6} />
                <AppText variant="labelMd" style={styles.archiveText}>
                  {archived ? t("coffeeForm.unarchive") : t("coffeeForm.archive")}
                </AppText>
              </Pressable>
              <Pressable
                onPress={onDelete}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("coffeeForm.a11y.deleteCoffee")}
                style={({ pressed }) => [styles.deleteBtn, pressed && styles.deletePressed]}
              >
                <TrashIcon size={16} color={colors.tertiary} thickness={1.6} />
                <AppText variant="labelMd" style={styles.deleteText}>{t("common.delete")}</AppText>
              </Pressable>
            </View>
          ) : null}
        </View>
        <AppText variant="labelSm">{editingId ? t("coffeeForm.editKicker") : t("coffeeForm.newKicker")}</AppText>
        <AppText variant="headlineLg" style={styles.title}>
          {editingId ? t("coffeeForm.editTitle") : t("coffeeForm.newTitle")}
        </AppText>

        {!revealed ? (
          <NaturalLanguageIntake
            kicker={t("coffeeForm.intakeKicker")}
            placeholder={t("coffeeForm.intakePlaceholder")}
            buildPrompt={buildCoffeeIntakePrompt}
            parse={parseCoffeeIntake}
            onParsed={applyParsed}
            onManual={() => setRevealed(true)}
          />
        ) : (
          <>
            <AppText variant="labelSm" style={styles.firstSection}>{t("coffeeForm.photosSection")}</AppText>
            <View style={styles.photoRow}>
              {photos.map((p) => (
                <PhotoTile key={p.id} uri={p.uri} onRemove={() => onRemovePhoto(p.id)} removeLabel={t("coffeeForm.removePhoto")} />
              ))}
              {photos.length < photoStore.MAX_PHOTOS ? (
                <AddPhotoTile label={t("coffeeForm.addPhoto")} onPress={onAddPhoto} />
              ) : null}
            </View>

            <AppText variant="labelSm" style={styles.section}>{t("coffeeForm.beanSection")}</AppText>
            <View onLayout={(e) => { roasterYRef.current = e.nativeEvent.layout.y; }}>
              <RoasterField
                query={roasterQuery} onQueryChange={setRoasterQuery}
                pick={roasterPick} onPick={setRoasterPick}
                roasters={roasters} onSearchFocus={revealRoasterList}
              />
            </View>
            <TextField label={t("coffeeForm.nameLabel")} value={name} onChangeText={setName} placeholder={t("coffeeForm.namePlaceholder")} required autoCapitalize="words" />

            <AppText variant="labelSm" style={styles.section}>{t("coffeeForm.detailsSection")}</AppText>
            <View style={styles.row}>
              <TextField label={t("coffeeForm.originLabel")} value={origin} onChangeText={setOrigin} placeholder={t("coffeeForm.originPlaceholder")} autoCapitalize="words" style={styles.col} />
              <TextField label={t("coffeeForm.processLabel")} value={process} onChangeText={setProcess} placeholder={t("coffeeForm.processPlaceholder")} style={styles.col} />
            </View>
            <View style={styles.row}>
              <TextField label={t("coffeeForm.roastLevelLabel")} value={roastLevel} onChangeText={setRoastLevel} placeholder={t("coffeeForm.roastLevelPlaceholder")} style={styles.col} />
              <TextField label={t("coffeeForm.roastDateLabel")} value={roastDate} onChangeText={setRoastDate} placeholder={t("coffeeForm.roastDatePlaceholder")} autoCapitalize="none" style={styles.col} />
            </View>

            <AppText variant="labelSm" style={styles.section}>{t("coffeeForm.notesSection")}</AppText>
            <TextField value={notes} onChangeText={setNotes} multiline placeholder={t("coffeeForm.notesPlaceholder")} />

            <View style={styles.actions}>
              <PillButton label={editingId ? t("coffeeForm.saveEdit") : t("coffeeForm.saveNew")} onPress={onSave} />
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.container },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  backBtn: { height: 34, justifyContent: "center" },
  // Archive (grey) + Delete (cherry) pills, top-right of the form (edit mode only).
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  archiveBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 999, borderWidth: 1, borderColor: colors.outlineVariant,
    paddingLeft: 12, paddingRight: 14, paddingVertical: 7,
  },
  archivePressed: { opacity: 0.55, backgroundColor: "rgba(60,50,45,0.06)" },
  archiveText: { color: colors.onSurfaceVariant },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 999, borderWidth: 1, borderColor: colors.outlineVariant,
    paddingLeft: 12, paddingRight: 14, paddingVertical: 7,
  },
  deletePressed: { opacity: 0.55, backgroundColor: "rgba(171,11,24,0.08)" },
  deleteText: { color: colors.tertiary },
  title: { marginTop: 6, marginBottom: spacing.base },
  section: { marginTop: spacing.section, marginBottom: spacing.gutter },
  // The leading section (Photos) sits snug under the title — where the hero image used to be.
  firstSection: { marginTop: spacing.base, marginBottom: spacing.gutter },
  row: { flexDirection: "row", gap: spacing.gutter },
  col: { flex: 1 },
  // Up to three photo tiles, left-aligned in one row (the tiles size themselves).
  photoRow: { flexDirection: "row", gap: spacing.gutter, justifyContent: "flex-start" },
  actions: { marginTop: spacing.section },
});
