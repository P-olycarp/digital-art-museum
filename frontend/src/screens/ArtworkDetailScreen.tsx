import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ArtworkViewer } from '../components/ArtworkViewer';
import { colors } from '../theme/colors';
import { proxiedImage } from '../api/client';
import { addToHistory } from '../utils/history';
import { isSaved, toggleSaved } from '../utils/collections';
import { RootStackParamList } from '../navigation/types';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type DetailRouteProp = RouteProp<RootStackParamList, 'ArtworkDetail'>;

export const ArtworkDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<DetailRouteProp>();
  const { artwork } = route.params;
  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  React.useEffect(() => { isSaved(artwork.id).then(setSaved); }, [artwork.id]);
  const onToggleSaved = async () => { const next = await toggleSaved(artwork as any); setSaved(next); };
  React.useEffect(() => { addToHistory(artwork as any); }, [artwork.id]);

  const toggleProvenance = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setProvenanceOpen((prev) => !prev);
  };

  const handleOpenMuseumLink = async () => {
    if (!artwork.sourceUrl) return;
    const supported = await Linking.canOpenURL(artwork.sourceUrl);
    if (supported) {
      await Linking.openURL(artwork.sourceUrl);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {artwork.museum}
        </Text>
        <TouchableOpacity
          style={styles.iconBtn}
          accessibilityLabel="Bookmark artwork"
          onPress={onToggleSaved}
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={saved ? colors.accentGold : colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <ArtworkViewer
          imageUrl={proxiedImage(artwork.imageUrl, 720)}
          alt={artwork.title}
          height={410}
        />

        <View style={styles.body}>
          <Text style={styles.museumTag}>{artwork.museum.toUpperCase()}</Text>
          <Text style={styles.title}>{artwork.title}</Text>
          <Text style={styles.artist}>{artwork.artist}</Text>

          <View style={styles.metaGrid}>
            <MetaRow label="Date" value={artwork.date} />
            <MetaRow label="Medium" value={artwork.medium} />
            {artwork.dimensions && (
              <MetaRow label="Dimensions" value={artwork.dimensions} />
            )}
            <MetaRow label="Collection" value={artwork.museum} />
          </View>

          {artwork.description ? (
            <Text style={styles.description}>{artwork.description}</Text>
          ) : null}

          {artwork.sourceUrl && (
            <TouchableOpacity
              style={styles.museumLinkBtn}
              activeOpacity={0.8}
              onPress={handleOpenMuseumLink}
            >
              <Text style={styles.museumLinkText}>View at museum</Text>
              <Ionicons
                name="open-outline"
                size={16}
                color={colors.accentGold}
              />
            </TouchableOpacity>
          )}

          <View style={styles.accordion}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.75}
              onPress={toggleProvenance}
            >
              <Text style={styles.accordionTitle}>Provenance & Details</Text>
              <Ionicons
                name={provenanceOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>

            {provenanceOpen && (
              <View style={styles.accordionBody}>
                {artwork.culture && (
                  <MetaRow label="Culture" value={artwork.culture} />
                )}
                <MetaRow
                  label="Rights"
                  value={artwork.rightsLabel || 'Public Domain / Open Access'}
                />
                <MetaRow label="Object ID" value={artwork.id} />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const MetaRow: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <View style={styles.metaRow}>
    <Text style={styles.metaLabel}>{label}</Text>
    <Text style={styles.metaValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  iconBtn: { padding: 4 },
  headerTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  scrollContent: { paddingBottom: 48 },
  body: { paddingHorizontal: 22, paddingTop: 24 },
  museumTag: {
    color: colors.accentGold,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: 'Georgia',
    fontSize: 30,
    lineHeight: 36,
  },
  artist: {
    color: colors.textSecondary,
    fontSize: 16,
    marginTop: 6,
    marginBottom: 20,
  },
  metaGrid: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    gap: 10,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  metaLabel: { color: colors.textMuted, fontSize: 13, width: 96 },
  metaValue: {
    color: colors.textPrimary,
    fontSize: 13,
    flex: 1,
    textAlign: 'right',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 22,
  },
  museumLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.accentGold,
    backgroundColor: colors.accentGoldMuted,
    marginBottom: 24,
  },
  museumLinkText: {
    color: colors.accentGold,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  accordion: {
    backgroundColor: colors.surface,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  accordionTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
});