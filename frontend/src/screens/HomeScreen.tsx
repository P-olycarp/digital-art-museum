import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, FlatList, LayoutChangeEvent, Platform, Pressable,
  RefreshControl, StyleSheet, Text, View, ViewToken,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Artwork, proxiedImage } from '../api/client';
import { useFeed } from '../hooks/useFeed';
import { prefetchImages } from '../utils/prefetch';
import { colors } from '../theme/colors';

const PLACEHOLDER = { blurhash: 'L6Pj0^jE.AyE_3t7t7R**0o#DgR4' };
const PREFETCH_AHEAD = 4;
const MAX_CARD_WIDTH = 640;

const ArtworkCard = React.memo(function ArtworkCard(
  { item, width, height, priority }: { item: Artwork; width: number; height: number; priority: 'high' | 'normal' },
) {
  const uri = item.thumbnailUrl || item.imageUrl;
  return (
    <View style={{ width, height, backgroundColor: '#0b0b0c', paddingHorizontal: 24, paddingTop: 28 }}>
      <View style={styles.frameOuter}>
        <View style={styles.frameInner}>
          <Image
            source={{ uri }}
            style={styles.artworkImage}
            contentFit="contain"
            transition={0}
            cachePolicy="memory-disk"
            placeholder={PLACEHOLDER}
            recyclingKey={item.id}
            priority={priority}
          />
        </View>
      </View>
      <View style={styles.infoBlock}>
        <Text style={styles.museumLabel}>{(item.museum || '').toUpperCase()}</Text>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.artist}>{item.artist || 'Unknown'} · {item.date || ''}</Text>
      </View>
    </View>
  );
});

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const feed = useFeed();
  const listRef = useRef<FlatList<Artwork>>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [index, setIndex] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((p) => (p.w === width && p.h === height ? p : { w: width, h: height }));
  };
  const cardW = Math.min(box.w, MAX_CARD_WIDTH);
  const itemH = box.h - 52;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const i = viewableItems.find((v) => v.isViewable)?.index;
    if (i != null) { setIndex(i); feed.onIndexChange(i); }
  }).current;

  useEffect(() => {
    if (!cardW) return;
    const t = setTimeout(() => {
      const urls = feed.items
        .slice(index + 1, index + 1 + PREFETCH_AHEAD)
        .map((a) => a.thumbnailUrl || a.imageUrl);
      prefetchImages(urls);
    }, 150);
    return () => clearTimeout(t);
  }, [index, cardW, feed.items]);

  useEffect(() => {
    const sub = AppState.addEventListener('memoryWarning', () => Image.clearMemoryCache());
    return () => sub.remove();
  }, []);

  const getItemLayout = useCallback((_: unknown, i: number) => ({ length: itemH, offset: itemH * i, index: i }), [itemH]);

  const renderItem = useCallback(({ item, index: i }: { item: Artwork; index: number }) => (
    <ArtworkCard item={item} width={cardW} height={itemH} priority={i === 0 ? 'high' : 'normal'} />
  ), [cardW, itemH]);

  const refreshAndTop = useCallback(async () => {
    await feed.refresh();
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [feed.refresh]);

  const showPending = () => {
    feed.applyPending();
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const footer = feed.items.length ? (
    <View style={{ height: itemH, width: cardW, alignItems: 'center', justifyContent: 'center' }}>
      {feed.error ? (
        <Pressable onPress={feed.loadMore}><Text style={styles.artist}>Couldn't load more. Tap to retry</Text></Pressable>
      ) : feed.hasMore ? (
        <ActivityIndicator color={colors.accentGold} />
      ) : (
        <>
          <Text style={styles.title}>You've seen it all</Text>
          <Pressable onPress={refreshAndTop} style={styles.btn}><Text style={styles.btnText}>Start a new feed</Text></Pressable>
        </>
      )}
    </View>
  ) : null;

  return (
    <View style={styles.root} onLayout={onLayout}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.navigate('Search')} style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <Text style={styles.searchPlaceholder}>Search artworks, artists…</Text>
        </Pressable>
      </View>

      {feed.initialLoading && <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.accentGold} />}

      {!feed.initialLoading && feed.items.length === 0 && feed.error && (
        <View style={styles.center}>
          <Text style={styles.artist}>{feed.error}</Text>
          <Pressable onPress={refreshAndTop} style={styles.btn}><Text style={styles.btnText}>Retry</Text></Pressable>
        </View>
      )}

      {itemH > 0 && feed.items.length > 0 && (
        <FlatList
          ref={listRef}
          style={{ width: cardW, height: itemH }}
          data={feed.items}
          keyExtractor={(a) => a.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          ListFooterComponent={footer}
          snapToInterval={itemH}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          windowSize={5}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          removeClippedSubviews={Platform.OS === 'android'}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={viewabilityConfig}
          onEndReached={feed.loadMore}
          onEndReachedThreshold={2}
          onScroll={(e) => feed.noteScroll(e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={32}
          refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={refreshAndTop} tintColor={colors.accentGold} />}
        />
      )}

      {!!feed.pending && (
        <Pressable onPress={showPending} style={styles.pill}>
          <Text style={styles.btnText}>New artworks</Text>
        </Pressable>
      )}

      {Platform.OS === 'web' && (
        <Pressable onPress={refreshAndTop} style={styles.webRefresh}>
          <Text style={styles.btnText}>{feed.refreshing ? '…' : '↻'}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, height: 40, gap: 8 },
  searchPlaceholder: { color: colors.textMuted, fontSize: 14 },
  topBar: { width: '100%', height: 52, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  brandTitle: { color: colors.textPrimary, fontFamily: 'Georgia', fontSize: 14, letterSpacing: 3 },
  frameOuter: { flex: 1, padding: 8, borderWidth: 1, borderColor: colors.frameGold, backgroundColor: '#12110F', justifyContent: 'center' },
  frameInner: { flex: 1, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.surface },
  artworkImage: { width: '100%', height: '100%' },
  infoBlock: { paddingTop: 24, gap: 6 },
  museumLabel: { color: colors.accentGold, fontSize: 11, fontWeight: '600', letterSpacing: 1.5 },
  title: { color: colors.textPrimary, fontFamily: 'Georgia', fontSize: 28, lineHeight: 34 },
  artist: { color: colors.textSecondary, fontSize: 14, marginBottom: 6 },
  btn: { marginTop: 16, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: '#2a2a2e' },
  btnText: { color: '#fff', fontWeight: '600' },
  pill: { position: 'absolute', top: 64, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#3b5bdb' },
  webRefresh: { position: 'absolute', top: 8, right: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: '#2a2a2e', alignItems: 'center', justifyContent: 'center' },
});