import React, { useCallback, useState } from 'react';
import { View, FlatList, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ArtworkCard } from '../components/ArtworkCard';
import { Artwork } from '../api/client';
import { getSaved, removeSaved } from '../utils/collections';
import { colors } from '../theme/colors';

export const CollectionsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    getSaved().then((list) => { setItems(list); setLoading(false); });
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleRemove = async (id: string) => {
    await removeSaved(id);
    load();
  };

  if (loading) return <ActivityIndicator style={{ flex: 1, backgroundColor: colors.background }} color={colors.accentGold} />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.heading}>Saved Artworks</Text>
      <FlatList
        data={items}
        keyExtractor={(a) => a.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <ArtworkCard artwork={item} style={styles.card} onPress={(artwork) => navigation.navigate('ArtworkDetail', { artwork })} />
            <Pressable style={styles.removeBtn} onPress={() => handleRemove(item.id)}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.emptySub}>Tap the bookmark icon on any artwork to save it here.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  heading: { color: colors.textPrimary, fontFamily: 'Georgia', fontSize: 22, paddingHorizontal: 16, paddingVertical: 16 },
  grid: { padding: 16, paddingBottom: 40 },
  row: { gap: 12, marginBottom: 12 },
  cardWrap: { flex: 1 },
  card: { flex: 1 },
  removeBtn: { alignSelf: 'center', marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#2a2a2e' },
  removeText: { color: colors.textSecondary, fontSize: 11 },
  empty: { paddingTop: 80, alignItems: 'center', paddingHorizontal: 32 },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '500' },
  emptySub: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 6 },
});