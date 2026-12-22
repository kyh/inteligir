import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from "expo-image-picker";
import type { ImagePickerOptions } from "expo-image-picker";
import { ActionSheetIOS } from "react-native";
import { messageOf } from "../lib/error-message.ts";
import type { PhoneSaves } from "./phone-saves.ts";
import { photoName, photoResize, photoType } from "./photo-plan.ts";
import type { PhotoType } from "./photo-plan.ts";

type PhotoIngest =
  | { kind: "picked"; fileId: string }
  | { kind: "cancelled" }
  | { kind: "refused"; message: string };

const NOT_SENT = "The photo didn't reach your workspace. Check your connection and try again.";

type PhotoSource = "camera" | "library";

const CHOICES: readonly { label: string; source: PhotoSource | null }[] = [
  { label: "Cancel", source: null },
  { label: "Take Photo", source: "camera" },
  { label: "Choose from Library", source: "library" },
];

const PICKER_OPTIONS: ImagePickerOptions = {
  allowsMultipleSelection: false,
  exif: false,
  mediaTypes: ["images"],
};

const JPEG_QUALITY = 0.8;

const chooseSource: () => Promise<PhotoSource | null> = async () =>
  // oxlint-disable-next-line promise/avoid-new -- the sheet answers through a callback, which only a promise can hand to an await
  await new Promise((resolve) => {
    ActionSheetIOS.showActionSheetWithOptions(
      { cancelButtonIndex: 0, options: CHOICES.map((choice) => choice.label) },
      (index) => {
        resolve(CHOICES[index]?.source ?? null);
      },
    );
  });

interface PickedPhoto {
  kind: "photo";
  type: PhotoType;
  uri: string;
}

const pick = async (source: PhotoSource) => {
  if (source === "camera") {
    const permission = await requestCameraPermissionsAsync();

    if (!permission.granted) {
      return {
        kind: "refused",
        message: "To take a photo, allow camera access for Inteligir in Settings.",
      } satisfies PhotoIngest | PickedPhoto;
    }
  }

  const result =
    source === "camera"
      ? await launchCameraAsync(PICKER_OPTIONS)
      : await launchImageLibraryAsync(PICKER_OPTIONS);

  const asset = result.canceled ? undefined : result.assets[0];

  return (
    asset === undefined
      ? { kind: "cancelled" }
      : { kind: "photo", type: photoType(asset.mimeType), uri: asset.uri }
  ) satisfies PhotoIngest | PickedPhoto;
};

const removed = (file: File) => {
  try {
    file.delete();

    return true;
  } catch {
    return false;
  }
};

const reencoded = async ({ type, uri }: PickedPhoto) => {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const size = photoResize(original.width, original.height);

  const image =
    size === null
      ? original
      : await ImageManipulator.manipulate(original).resize(size).renderAsync();

  const saved = await image.saveAsync(
    type === "image/png"
      ? { format: SaveFormat.PNG }
      : { compress: JPEG_QUALITY, format: SaveFormat.JPEG },
  );

  const file = new File(saved.uri);
  const bytes = await file.bytes();
  removed(file);

  return new Uint8Array(bytes) satisfies Uint8Array<ArrayBuffer>;
};

export const ingestPhoto = async (saves: Pick<PhoneSaves, "addFile">, parentId: string | null) => {
  const source = await chooseSource();

  if (source === null) {
    return { kind: "cancelled" } satisfies PhotoIngest;
  }

  try {
    const picked = await pick(source);

    if (picked.kind !== "photo") {
      return picked;
    }

    const saved = await saves.addFile(
      {
        bytes: await reencoded(picked),
        mime: picked.type,
        name: photoName(new Date(), picked.type),
      },
      { parentId },
    );

    switch (saved.kind) {
      case "answered": {
        return { fileId: saved.answer.id, kind: "picked" } satisfies PhotoIngest;
      }

      case "refused": {
        return { kind: "refused", message: saved.message } satisfies PhotoIngest;
      }

      case "wait":
      case "gone": {
        return { kind: "refused", message: NOT_SENT } satisfies PhotoIngest;
      }

      default: {
        throw new Error(`unexpected ${String(saved satisfies never)}`);
      }
    }
  } catch (error) {
    return {
      kind: "refused",
      message: `The photo could not be added: ${messageOf(error)}`,
    } satisfies PhotoIngest;
  }
};
