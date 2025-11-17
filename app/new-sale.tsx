import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import type { Product } from "@/db/schema";
import {
  createSale,
  createSaleItems,
  getAllProducts,
  getLatestStockRecordPrice,
} from "@/lib/db-queries";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface SaleItem {
  productId: number;
  product: Product;
  qty: number;
  price: number;
}

export default function NewSaleScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await getAllProducts();
      setProducts(data.filter((p) => (p.stockCount || 0) > 0));
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const filteredProducts = products.filter((product) => {
    if (!productSearchQuery.trim()) return true;
    const query = productSearchQuery.toLowerCase();
    const colorCode = product.colorCode.toLowerCase();
    const color = (product.color || "").toLowerCase();

    const productName = `${product.colorCode}${
      product.color ? ` - ${product.color}` : ""
    } - ${product.thickness}`;

    return (
      productName.toLowerCase().includes(query) ||
      colorCode.includes(query) ||
      color.includes(query)
    );
  });

  const handleProductSelect = async (product: Product) => {
    setSelectedProductId(product.id!);
    setSelectedProduct(product);
    setShowProductDropdown(false);
    setProductSearchQuery("");

    // Get latest stock record price and populate price field
    try {
      const latestPrice = await getLatestStockRecordPrice(product.id!);
      if (latestPrice !== null) {
        setPrice(latestPrice.toString());
      } else {
        setPrice("");
      }
    } catch (error) {
      console.error("Error fetching latest price:", error);
      setPrice("");
    }
  };

  const handleAddItem = () => {
    if (
      !selectedProductId ||
      !selectedProduct ||
      !qty.trim() ||
      !price.trim()
    ) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    const qtyNum = parseInt(qty);
    const priceNum = parseFloat(price);

    if (isNaN(qtyNum) || isNaN(priceNum) || qtyNum <= 0 || priceNum < 0) {
      Alert.alert("Error", "Please enter valid numbers");
      return;
    }

    const currentStock = selectedProduct.stockCount || 0;
    const existingQty = saleItems
      .filter((item) => item.productId === selectedProductId)
      .reduce((sum, item) => sum + item.qty, 0);

    if (existingQty + qtyNum > currentStock) {
      Alert.alert(
        "Error",
        `Not enough stock. Available: ${currentStock - existingQty}`
      );
      return;
    }

    setSaleItems([
      ...saleItems,
      {
        productId: selectedProductId,
        product: selectedProduct,
        qty: qtyNum,
        price: priceNum,
      },
    ]);
    setSelectedProductId(null);
    setSelectedProduct(null);
    setQty("");
    setPrice("");
  };

  const handleRemoveItem = (index: number) => {
    setSaleItems(saleItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (saleItems.length === 0) {
      Alert.alert("Error", "Please add at least one item to the sale");
      return;
    }

    try {
      setLoading(true);
      const sale = await createSale();
      await createSaleItems(
        sale.id!,
        saleItems.map((item) => ({
          productId: item.productId,
          qty: item.qty,
          price: item.price,
        }))
      );

      Alert.alert("Success", "Sale created successfully", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error("Error creating sale:", error);
      Alert.alert("Error", "Failed to create sale");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
    }).format(amount);
  };

  const totalAmount = saleItems.reduce(
    (sum, item) => sum + item.qty * item.price,
    0
  );

  return (
    <ScrollView style={styles.scrollView}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          New Sale
        </ThemedText>

        <ThemedView style={styles.form}>
          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Product *
            </ThemedText>
            <TouchableOpacity
              style={styles.combobox}
              onPress={() => setShowProductDropdown(true)}
              activeOpacity={0.7}
            >
              <ThemedText
                style={[
                  styles.comboboxText,
                  !selectedProduct && styles.comboboxPlaceholder,
                ]}
              >
                {selectedProduct
                  ? `${selectedProduct.colorCode}${
                      selectedProduct.color ? ` - ${selectedProduct.color}` : ""
                    } - ${selectedProduct.thickness} (${selectedProduct.stockCount} in stock)`
                  : "Search and select a product"}
              </ThemedText>
              <ThemedText style={styles.comboboxArrow}>▼</ThemedText>
            </TouchableOpacity>

            <Modal
              visible={showProductDropdown}
              transparent
              animationType="fade"
              onRequestClose={() => {
                setShowProductDropdown(false);
                setProductSearchQuery("");
              }}
            >
              <Pressable
                style={styles.modalOverlay}
                onPress={() => {
                  setShowProductDropdown(false);
                  setProductSearchQuery("");
                }}
              >
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <ThemedView style={styles.comboboxDropdown}>
                    <View style={styles.searchContainer}>
                      <TextInput
                        style={styles.searchInput}
                        placeholder="Search products..."
                        placeholderTextColor="#999"
                        value={productSearchQuery}
                        onChangeText={setProductSearchQuery}
                        autoFocus
                      />
                    </View>
                    <ScrollView
                      style={styles.comboboxOptions}
                      nestedScrollEnabled
                    >
                      {filteredProducts.length === 0 ? (
                        <ThemedView style={styles.emptyOption}>
                          <ThemedText
                            type="default"
                            style={styles.emptyOptionText}
                          >
                            No products found
                          </ThemedText>
                        </ThemedView>
                      ) : (
                        filteredProducts.map((product) => (
                          <TouchableOpacity
                            key={product.id}
                            style={[
                              styles.comboboxOption,
                              selectedProductId === product.id &&
                                styles.comboboxOptionSelected,
                            ]}
                            onPress={() => handleProductSelect(product)}
                            activeOpacity={0.7}
                          >
                            <ThemedText
                              style={[
                                styles.comboboxOptionText,
                                selectedProductId === product.id &&
                                  styles.comboboxOptionTextSelected,
                              ]}
                            >
                              {product.colorCode}
                              {product.color && ` - ${product.color}`} - {product.thickness} (
                              {product.stockCount} in stock)
                            </ThemedText>
                          </TouchableOpacity>
                        ))
                      )}
                    </ScrollView>
                  </ThemedView>
                </Pressable>
              </Pressable>
            </Modal>
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Quantity *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="Enter quantity"
              placeholderTextColor="#999"
              value={qty}
              onChangeText={setQty}
              keyboardType="numeric"
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Price per Unit *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="Enter price per unit"
              placeholderTextColor="#999"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
          </ThemedView>

          <TouchableOpacity
            style={styles.addButton}
            onPress={handleAddItem}
            activeOpacity={0.7}
          >
            <ThemedText type="defaultSemiBold" style={styles.addButtonText}>
              + Add Item
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {saleItems.length > 0 && (
          <ThemedView style={styles.itemsSection}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Sale Items
            </ThemedText>
            {saleItems.map((item, index) => (
              <ThemedView key={index} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.itemProduct}>
                    {item.product.colorCode}
                    {item.product.color && ` - ${item.product.color}`} - {item.product.thickness}
                  </ThemedText>
                  <TouchableOpacity
                    onPress={() => handleRemoveItem(index)}
                    activeOpacity={0.7}
                  >
                    <ThemedText type="default" style={styles.removeButton}>
                      Remove
                    </ThemedText>
                  </TouchableOpacity>
                </View>
                <View style={styles.itemDetails}>
                  <ThemedText type="default" style={styles.itemDetail}>
                    Qty: {item.qty}
                  </ThemedText>
                  <ThemedText type="default" style={styles.itemDetail}>
                    Price: {formatCurrency(item.price)}
                  </ThemedText>
                  <ThemedText type="defaultSemiBold" style={styles.itemTotal}>
                    Total: {formatCurrency(item.qty * item.price)}
                  </ThemedText>
                </View>
              </ThemedView>
            ))}
            <ThemedView style={styles.totalCard}>
              <ThemedText type="defaultSemiBold" style={styles.totalLabel}>
                Grand Total:
              </ThemedText>
              <ThemedText type="defaultSemiBold" style={styles.totalAmount}>
                {formatCurrency(totalAmount)}
              </ThemedText>
            </ThemedView>
          </ThemedView>
        )}

        <TouchableOpacity
          style={[
            styles.submitButton,
            (loading || saleItems.length === 0) && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={loading || saleItems.length === 0}
          activeOpacity={0.7}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText type="defaultSemiBold" style={styles.submitButtonText}>
              Create Sale
            </ThemedText>
          )}
        </TouchableOpacity>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    marginBottom: 24,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
  },
  input: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#11181C",
  },
  combobox: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  comboboxText: {
    fontSize: 16,
    color: "#11181C",
    flex: 1,
  },
  comboboxPlaceholder: {
    color: "#999",
  },
  comboboxArrow: {
    fontSize: 12,
    color: "#11181C",
    opacity: 0.6,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  comboboxDropdown: {
    borderRadius: 12,
    width: 300,
    maxWidth: 300,
    maxHeight: 600,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    overflow: "hidden",
  },
  searchContainer: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(10, 126, 164, 0.1)",
  },
  searchInput: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#11181C",
  },
  comboboxOptions: {
    maxHeight: 300,
  },
  comboboxOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(10, 126, 164, 0.1)",
  },
  comboboxOptionSelected: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
  },
  comboboxOptionText: {
    fontSize: 16,
    color: "#11181C",
  },
  comboboxOptionTextSelected: {
    color: "#0a7ea4",
    fontWeight: "600",
  },
  emptyOption: {
    padding: 20,
    alignItems: "center",
  },
  emptyOptionText: {
    fontSize: 14,
    opacity: 0.6,
  },
  addButton: {
    backgroundColor: "#22c55e",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
  },
  itemsSection: {
    marginTop: 24,
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  itemCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  itemProduct: {
    fontSize: 16,
    flex: 1,
  },
  removeButton: {
    color: "#ef4444",
    fontSize: 14,
  },
  itemDetails: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
  },
  itemDetail: {
    fontSize: 14,
    opacity: 0.8,
  },
  itemTotal: {
    fontSize: 16,
    color: "#0a7ea4",
    marginLeft: "auto",
  },
  totalCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#0a7ea4",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    color: "#fff",
  },
  totalAmount: {
    fontSize: 20,
    color: "#fff",
  },
  submitButton: {
    backgroundColor: "#0a7ea4",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
  },
});
