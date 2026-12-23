import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import type { PaperImageAsset } from '../types/paperArtwork';

type UploadPaperArtworkScreenProps = {
  onBack: () => void;
  onSelected: (image: PaperImageAsset) => void;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function normalizeAsset(asset: ImagePicker.ImagePickerAsset): PaperImageAsset {
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    fileName: asset.fileName ?? null,
    fileSize: asset.fileSize ?? null,
    mimeType: asset.mimeType ?? null,
  };
}

function validateAsset(asset: ImagePicker.ImagePickerAsset) {
  if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_FILE_SIZE) {
    Alert.alert('图片过大', '请选择 20MB 以内的图片。');
    return false;
  }

  if (!asset.width || !asset.height) {
    Alert.alert('无法读取图片', '这张图片暂时无法识别，请换一张 JPG 或 PNG 图片再试。');
    return false;
  }

  return true;
}

export function UploadPaperArtworkScreen({ onBack, onSelected }: UploadPaperArtworkScreenProps) {
  const layout = useResponsiveLayout();
  const [isOpeningPicker, setIsOpeningPicker] = useState(false);

  const chooseFromLibrary = async () => {
    if (isOpeningPicker) return;
    setIsOpeningPicker(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (!validateAsset(asset)) return;
      onSelected(normalizeAsset(asset));
    } catch {
      Alert.alert('无法打开相册', '请检查系统权限后再试。');
    } finally {
      setIsOpeningPicker(false);
    }
  };

  const takePhoto = async () => {
    if (isOpeningPicker) return;
    setIsOpeningPicker(true);

    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('需要相机权限', '允许访问相机后，才能拍摄纸质作品。');
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (!validateAsset(asset)) return;
      onSelected(normalizeAsset(asset));
    } catch {
      Alert.alert('无法打开相机', '当前设备暂时无法调用相机，可以先从相册选择作品。');
    } finally {
      setIsOpeningPicker(false);
    }
  };

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: undefined,
            paddingHorizontal: layout.contentPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconButton} onPress={onBack} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={24} color="#263238" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>上传纸质作品</Text>
          <View style={styles.iconButton} />
        </View>

        <Text style={styles.subtitle}>记录你的纸上创作，让它也进入专属花园</Text>

        <TouchableOpacity
          style={styles.uploadArea}
          onPress={() => void chooseFromLibrary()}
          activeOpacity={0.82}
          disabled={isOpeningPicker}
        >
          <View style={styles.uploadIconCircle}>
            {isOpeningPicker ? (
              <ActivityIndicator color="#18B7AA" />
            ) : (
              <Ionicons name="camera-outline" size={44} color="#18B7AA" />
            )}
          </View>
          <Text style={styles.uploadTitle}>点击选择你的纸质画作</Text>
          <Text style={styles.uploadHint}>建议 JPG / PNG，单张不超过 20MB</Text>
        </TouchableOpacity>

        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => void takePhoto()}
            activeOpacity={0.84}
            disabled={isOpeningPicker}
          >
            <Ionicons name="camera" size={23} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>拍照上传</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => void chooseFromLibrary()}
            activeOpacity={0.8}
            disabled={isOpeningPicker}
          >
            <Ionicons name="images-outline" size={23} color="#18B7AA" />
            <Text style={styles.secondaryButtonText}>从相册选择</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIconWrap}>
            <Ionicons name="bulb-outline" size={20} color="#FF9F43" />
          </View>
          <View style={styles.tipCopy}>
            <Text style={styles.tipTitle}>拍摄小贴士</Text>
            <Text style={styles.tipText}>尽量在光线充足、画面平整的环境下拍摄，后面调整会更方便。</Text>
          </View>
        </View>

        <View style={styles.flowCard}>
          <Text style={styles.flowTitle}>接下来</Text>
          <View style={styles.flowRow}>
            <View style={styles.flowItem}>
              <View style={styles.flowIndex}><Text style={styles.flowIndexText}>1</Text></View>
              <Text style={styles.flowText}>选择图片</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#B0BEC5" />
            <View style={styles.flowItem}>
              <View style={styles.flowIndex}><Text style={styles.flowIndexText}>2</Text></View>
              <Text style={styles.flowText}>调整画面</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#B0BEC5" />
            <View style={styles.flowItem}>
              <View style={styles.flowIndex}><Text style={styles.flowIndexText}>3</Text></View>
              <Text style={styles.flowText}>保存到花园</Text>
            </View>
          </View>
        </View>

        <View style={styles.previewDecoration}>
          <Image
            source={require('../../assets/homepage/flower1.png')}
            style={styles.flowerDecoration}
            resizeMode="contain"
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFBFB',
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 44,
  },
  topBar: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    color: '#263238',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 8,
    color: '#78909C',
    fontSize: 16,
    textAlign: 'center',
  },
  uploadArea: {
    marginTop: 30,
    minHeight: 360,
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#B8DDD9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  uploadIconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF8F7',
  },
  uploadTitle: {
    marginTop: 22,
    color: '#263238',
    fontSize: 21,
    fontWeight: '700',
  },
  uploadHint: {
    marginTop: 10,
    color: '#90A4AE',
    fontSize: 14,
  },
  actionGroup: {
    marginTop: 24,
    gap: 12,
  },
  primaryButton: {
    minHeight: 58,
    borderRadius: 18,
    backgroundColor: '#18B7AA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 58,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE7E8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  secondaryButtonText: {
    color: '#168F86',
    fontSize: 18,
    fontWeight: '700',
  },
  tipCard: {
    marginTop: 22,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: '#FFF8EC',
    flexDirection: 'row',
    gap: 12,
  },
  tipIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF0D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCopy: {
    flex: 1,
  },
  tipTitle: {
    color: '#7C5A16',
    fontSize: 15,
    fontWeight: '700',
  },
  tipText: {
    marginTop: 5,
    color: '#8D7445',
    fontSize: 14,
    lineHeight: 21,
  },
  flowCard: {
    marginTop: 18,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: '#F3FAF9',
  },
  flowTitle: {
    color: '#607D8B',
    fontSize: 13,
    fontWeight: '700',
  },
  flowRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flowItem: {
    alignItems: 'center',
    gap: 7,
  },
  flowIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DDF4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIndexText: {
    color: '#168F86',
    fontSize: 13,
    fontWeight: '800',
  },
  flowText: {
    color: '#607D8B',
    fontSize: 13,
  },
  previewDecoration: {
    height: 110,
    marginTop: 4,
    overflow: 'hidden',
    alignItems: 'center',
    opacity: 0.1,
  },
  flowerDecoration: {
    width: 170,
    height: 170,
  },
});
