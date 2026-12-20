import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Artwork, proxiedImage } from '../api/client';
import { colors } from '../theme/colors';

interface ArtworkCardProps {
  artwork: Artwork;
  onPress: (artwork: Artwork) => void;
  style?: StyleProp<ViewStyle>;
}

export const ArtworkCard: React.FC<ArtworkCardProps> = ({ artwork, onPress, style }) => {
  const uri = proxiedImage(artwork.thumbnailUrl || artwork.imageUrl, 180);
  return (
    <TouchableOpacity style={[styles.card, style]} activeOpacity={0.82} onPress={() => onPress(artwork)}>
      <View style={styles.imageContainer}>
        <Image source={{ uri }} style={styles.image} contentFit="cover" transition={0} cachePolicy="memory-disk" recyclingKey={artwork.id} />
      </View>
      <View style={styles.meta}>
        <Text style={styles.museum} numberOfLines={1}>{(artwork.museum || '').toUpperCase()}</Text>
        <Text style={styles.title} numberOfLines={2}>{artwork.title}</Text>
        <Text style={styles.artist} numberOfLines={1}>{artwork.artist || 'Unknown'}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle },
  imageContainer: { width: '100%', aspectRatio: 0.85, backgroundColor: colors.surfaceElevated },
  image: { width: '100%', height: '100%' },
  meta: { padding: 12, gap: 4 },
  museum: { color: colors.accentGold, fontSize: 10, fontWeight: '600', letterSpacing: 1.1 },
  title: { color: colors.textPrimary, fontFamily: 'Georgia', fontSize: 14, lineHeight: 19 },
  artist: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
});