import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import type { Product } from "@/db/schema";
import { createStockRecord, getAllProducts } from "@/lib/db-queries";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function NewStockRecordScreen() {
  const params = useLocalSearchParams<{ productId?: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    params.productId ? parseInt(params.productId) : null
  );
  const [batch, setBatch] = useState("");
  const [cost, setCost] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await getAllProducts();
      setProducts(data);
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  const generateBatch = () =>{
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const milliseconds = String(date.getMilliseconds()).padStart(3, '0');
    setBatch(`${year}${month}${day}${hours}${minutes}${seconds}${milliseconds}`);
  }


  const handleSubmit = async () => {
    if (!selectedProductId) {
      Alert.alert("Error", "Please select a product");
      return;
    }
    if (!batch.trim() || !cost.trim() || !qty.trim() || !price.trim()) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    const costNum = parseFloat(cost);
    const qtyNum = parseInt(qty);
    const priceNum = parseFloat(price);

    if (
      isNaN(costNum) ||
      isNaN(qtyNum) ||
      isNaN(priceNum) ||
      costNum < 0 ||
      qtyNum <= 0 ||
      priceNum < 0
    ) {
      Alert.alert("Error", "Please enter valid numbers");
      return;
    }

    try {
      setLoading(true);
      await createStockRecord({
        productId: selectedProductId,
        batch: batch.trim(),
        cost: costNum,
        qty: qtyNum,
        price: priceNum,
      });

      Alert.alert("Success", "Stock record created successfully", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error("Error creating stock record:", error);
      Alert.alert("Error", "Failed to create stock record");
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  return (
    <ScrollView style={styles.scrollView}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          New Stock Record
        </ThemedText>

        <ThemedView style={styles.form}>
          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Product *
            </ThemedText>
            {params.productId ? (
              <ThemedView style={styles.productDisplay}>
                <ThemedText type="default">
                  {selectedProduct
                    ? `${selectedProduct.colorCode}${
                        selectedProduct.color
                          ? ` - ${selectedProduct.color}`
                          : ""
                      } - ${selectedProduct.thickness}`
                    : "Loading..."}
                </ThemedText>
              </ThemedView>
            ) : (
              <ScrollView style={styles.productList} nestedScrollEnabled>
                {products.map((product) => (
                  <TouchableOpacity
                    key={product.id}
                    style={[
                      styles.productOption,
                      selectedProductId === product.id &&
                        styles.productOptionSelected,
                    ]}
                    onPress={() => setSelectedProductId(product.id!)}
                  >
                    <ThemedText
                      type="default"
                      style={[
                        styles.productOptionText,
                        selectedProductId === product.id &&
                          styles.productOptionTextSelected,
                      ]}
                    >
                      {product.colorCode}
                      {product.color && ` - ${product.color}`} -{" "}
                      {product.thickness}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Batch *
            </ThemedText>
            <View style={{position: "relative"}}>
              <TextInput
                style={{...styles.input, paddingRight: 56}}
                placeholder="BATCH 12345"
                placeholderTextColor="#999"
                value={batch}
                onChangeText={setBatch}
              />
              {
                // auto gee=nerate
              }
              <TouchableOpacity style={{position: "absolute", right: 0, top: "50%", transform: [{translateY: "-50%"}], padding: 8}} onPress={generateBatch}>
                <IconSymbol size={28} name="star.slash" color={"#0a7ea4"} />
              </TouchableOpacity>
            </View>
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Unit Cost *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="200"
              placeholderTextColor="#999"
              value={cost}
              onChangeText={setCost}
              keyboardType="decimal-pad"
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Quantity *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="25"
              placeholderTextColor="#999"
              value={qty}
              onChangeText={setQty}
              keyboardType="numeric"
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Selling Price *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="350"
              placeholderTextColor="#999"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
          </ThemedView>

          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.7}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText
                type="defaultSemiBold"
                style={styles.submitButtonText}
              >
                Create Stock Record
              </ThemedText>
            )}
          </TouchableOpacity>
        </ThemedView>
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
  productDisplay: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    borderRadius: 8,
    padding: 12,
  },
  productList: {
    maxHeight: 200,
  },
  productOption: {
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  productOptionSelected: {
    backgroundColor: "#0a7ea4",
    borderColor: "#0a7ea4",
  },
  productOptionText: {
    fontSize: 16,
  },
  productOptionTextSelected: {
    color: "#fff",
  },
  submitButton: {
    backgroundColor: "#0a7ea4",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
  },
});
