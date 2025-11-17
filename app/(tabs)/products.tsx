import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAllProducts } from '@/lib/db-queries';
import type { Product } from '@/db/schema';

export default function ProductsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await getAllProducts();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProducts();
  };

  const handleProductPress = (productId: number) => {
    router.push(`/product/${productId}`);
  };

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" style={styles.loader} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <ThemedText type="title" style={styles.title}>
          Products
        </ThemedText>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/new-product')}
          activeOpacity={0.7}>
          <ThemedText type="defaultSemiBold" style={styles.addButtonText}>
            + Add Product
          </ThemedText>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {products.length === 0 ? (
          <ThemedView style={styles.emptyContainer}>
            <ThemedText type="default" style={styles.emptyText}>
              No products yet. Add your first product!
            </ThemedText>
          </ThemedView>
        ) : (
          <View style={styles.productsList}>
            {products.map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
                onPress={() => handleProductPress(product.id!)}
                activeOpacity={0.7}>
                <View style={styles.productHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.productCode}>
                    {product.colorCode}
                    {product.color && ` - ${product.color}`} - {product.thickness}
                  </ThemedText>
                  <ThemedView
                    style={[
                      styles.stockBadge,
                      product.stockCount === 0 && styles.stockBadgeEmpty,
                    ]}>
                    <ThemedText
                      type="default"
                      style={[
                        styles.stockText,
                        product.stockCount === 0 && styles.stockTextEmpty,
                      ]}>
                      {product.stockCount} in stock
                    </ThemedText>
                  </ThemedView>
                </View>
                <View style={styles.productDetails}>
                  {product.weight && (
                    <ThemedText type="default" style={styles.productDetail}>
                      Weight: {product.weight}g
                    </ThemedText>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 12,
  },
  title: {
    flex: 1,
  },
  addButton: {
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  productsList: {
    padding: 20,
    gap: 12,
  },
  productCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  productCode: {
    fontSize: 18,
    flex: 1,
  },
  stockBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stockBadgeEmpty: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  stockText: {
    fontSize: 12,
    color: '#22c55e',
  },
  stockTextEmpty: {
    color: '#ef4444',
  },
  productColor: {
    marginBottom: 8,
    opacity: 0.8,
  },
  productDetails: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  productDetail: {
    fontSize: 12,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
  },
  loader: {
    marginTop: 50,
  },
});
