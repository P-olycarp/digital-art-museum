import React, { useCallback, useState } from 'react';
import { View, FlatList, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ArtworkCard } from '../components/ArtworkCard';
import { Artwork } from '../api/client';
import { getHistory } from '../utils/history';
import { colors } from '../theme/colors';

export const HistoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getHistory().then((h) => {
        if (alive) { setItems(h); setLoading(false); }
      });
      return () => { alive = false; };
    }, [])
  );

  if (loading) return <ActivityIndicator style={{ flex: 1, backgroundColor: colors.background }} color={colors.accentGold} />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.heading}>Recently Viewed</Text>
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
            <Text style={styles.emptyText}>Artworks you open will appear here.</Text>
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
  card: { flex: 1 },
  empty: { paddingTop: 80, alignItems: 'center' },
  emptyText: { color: colors.textSecondary, fontSize: 14 },
});