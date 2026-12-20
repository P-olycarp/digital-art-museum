import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

interface ArtworkViewerProps {
  imageUrl: string;
  alt?: string;
  height?: number;
}

export const ArtworkViewer: React.FC<ArtworkViewerProps> = ({
  imageUrl,
  alt,
  height = 420,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const shimmerOpacity = useSharedValue(0.35);

  useEffect(() => {
    shimmerOpacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 850 }),
        withTiming(0.35, { duration: 850 })
      ),
      -1,
      false
    );
  }, [shimmerOpacity]);

  const resetTransform = () => {
    scale.value = withTiming(1, { duration: 220 });
    savedScale.value = 1;
    translateX.value = withTiming(0, { duration: 220 });
    translateY.value = withTiming(0, { duration: 220 });
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const nextScale = savedScale.value * e.scale;
      scale.value = Math.max(1, Math.min(nextScale, 4));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.02) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      } else {
        scale.value = withTiming(2.2);
        savedScale.value = 2.2;
      }
    });

  const composedGesture = Gesture.Simultaneous(
    doubleTapGesture,
    pinchGesture,
    panGesture
  );

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const skeletonStyle = useAnimatedStyle(() => ({
    opacity: shimmerOpacity.value,
  }));

  const handleRetry = () => {
    setError(false);
    setLoading(true);
    resetTransform();
  };

  return (
    <View style={[styles.wrapper, { height }]}>
      {loading && !error && (
        <Animated.View style={[styles.skeleton, skeletonStyle]}>
          <ActivityIndicator color={colors.accentGold} size="small" />
          <Text style={styles.skeletonLabel}>Loading artwork…</Text>
        </Animated.View>
      )}

      {error ? (
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={32}
            color={colors.textMuted}
          />
          <Text style={styles.errorTitle}>Unable to load artwork</Text>
          <Text style={styles.errorSub} numberOfLines={1}>
            {alt || 'Please check your connection and try again.'}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={handleRetry}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <GestureDetector gesture={composedGesture}>
          <View style={styles.gestureArea}>
            <Animated.Image
              source={{ uri: imageUrl }}
              accessibilityLabel={alt}
              resizeMode="contain"
              style={[styles.image, animatedImageStyle]}
              onLoadStart={() => setLoading(true)}
              onLoadEnd={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
            />
          </View>
        </GestureDetector>
      )}

      {!loading && !error && (
        <View style={styles.hintBadge} pointerEvents="none">
          <Ionicons name="expand-outline" size={12} color={colors.textPrimary} />
          <Text style={styles.hintText}>Pinch or double-tap to zoom</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    backgroundColor: '#090909',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  gestureArea: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: { width: '100%', height: '100%' },
  skeleton: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    zIndex: 2,
  },
  skeletonLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  errorContainer: { padding: 24, alignItems: 'center', gap: 8 },
  errorTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  errorSub: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.accentGold,
  },
  retryText: {
    color: colors.accentGold,
    fontSize: 13,
    fontWeight: '500',
  },
  hintBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.overlayDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  hintText: { color: colors.textPrimary, fontSize: 11 },
});