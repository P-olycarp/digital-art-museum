import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArtworkCard } from '../components/ArtworkCard';
import { MuseumFilter } from '../components/MuseumFilter';
import { Artwork, fetchArtworks } from '../api/client';
import { colors } from '../theme/colors';

const MEDIUMS = ['All', 'Painting', 'Sculpture', 'Drawing', 'Print'] as const;

export const MediumsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [selected, setSelected] = useState<string>('All');
  const [items, setItems] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (medium: string) => {
    setLoading(true);
    try {
      const q = medium === 'All' ? 'art' : medium.toLowerCase();
      const page = await fetchArtworks({ q, limit: 24 });
      const filtered = medium === 'All'
        ? page.items
        : page.items.filter((a) => (a.medium || '').toLowerCase().includes(medium.toLowerCase()));
      setItems(filtered);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(selected); }, [selected, load]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.heading}>By Medium</Text>
      <View style={styles.filters}>
        <MuseumFilter options={MEDIUMS} selected={selected as any} onSelect={(v) => setSelected(v)} />
      </View>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={colors.accentGold} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(a) => a.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ArtworkCard artwork={item} style={styles.card} onPress={(artwork) => navigation.navigate('ArtworkDetail', { artwork })} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No works in this medium</Text>
              <Text style={styles.emptySub}>Try another medium or tap All.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  heading: { color: colors.textPrimary, fontFamily: 'Georgia', fontSize: 22, paddingHorizontal: 16, paddingVertical: 16 },
  filters: { paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  grid: { padding: 16, paddingBottom: 40 },
  row: { gap: 12, marginBottom: 12 },
  card: { flex: 1 },
  empty: { paddingTop: 80, alignItems: 'center', paddingHorizontal: 32 },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '500' },
  emptySub: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 6 },
});