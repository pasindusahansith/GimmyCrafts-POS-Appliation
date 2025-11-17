import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { createProduct } from '@/lib/db-queries';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';

const THICKNESS_OPTIONS = ['3 PLY', '4 PLY', '5 PLY'];
const WEIGHT_OPTIONS = ['50', '100', '150', '200', '250', '300', '350', '400', '450', '500'];

export default function NewProductScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [colorCode, setColorCode] = useState('');
  const [color, setColor] = useState('');
  const [weight, setWeight] = useState('50');
  const [thickness, setThickness] = useState('');
  const [showThicknessDropdown, setShowThicknessDropdown] = useState(false);
  const [showWeightDropdown, setShowWeightDropdown] = useState(false);

  const handleWeightSelect = (value: string) => {
    setWeight(value);
    setShowWeightDropdown(false);
  };

  const handleThicknessSelect = (value: string) => {
    setThickness(value);
    setShowThicknessDropdown(false);
  };

  const handleSubmit = async () => {
    if (!colorCode.trim() || !thickness.trim()) {
      Alert.alert('Error', 'Color Code and Thickness are required');
      return;
    }

    try {
      setLoading(true);
      await createProduct({
        colorCode: colorCode.trim(),
        color: color.trim() || undefined,
        weight: weight ? parseFloat(weight) : undefined,
        thickness: thickness.trim(),
        stockCount: 0,
      });

      Alert.alert('Success', 'Product created successfully', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error('Error creating product:', error);
      Alert.alert(
        'Error',
        error.message?.includes('UNIQUE') 
          ? 'A product with this color code already exists'
          : 'Failed to create product'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scrollView}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          New Product
        </ThemedText>

        <ThemedView style={styles.form}>
          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Color Code *
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="MC 001"
              placeholderTextColor="#999"
              value={colorCode}
              onChangeText={setColorCode}
              autoCapitalize="none"
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Color (Optional)
            </ThemedText>
            <TextInput
              style={styles.input}
              placeholder="White"
              placeholderTextColor="#999"
              value={color}
              onChangeText={setColor}
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Weight *
            </ThemedText>
            {/* <TextInput
              style={styles.input}
              placeholder="Enter weight in grams (default: 50)"
              placeholderTextColor="#999"
              value={weight}
              onChangeText={setWeight}
              keyboardType="numeric"
            /> */}
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setShowWeightDropdown(true)}
              activeOpacity={0.7}>
              <ThemedText
                style={[
                  styles.dropdownText,
                  !weight && styles.dropdownPlaceholder,
                ]}>
                {`${weight} grams` || 'Enter weight in grams'}
              </ThemedText>
              <ThemedText style={styles.dropdownArrow}>▼</ThemedText>
            </TouchableOpacity>

            <Modal
              visible={showWeightDropdown}
              transparent
              animationType="fade"
              onRequestClose={() => setShowWeightDropdown(false)}>
              <Pressable
                style={styles.modalOverlay}
                onPress={() => setShowWeightDropdown(false)}>
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <ThemedView style={styles.dropdownOptions}>
                    {WEIGHT_OPTIONS.map((option) => (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.dropdownOption,
                          weight === option && styles.dropdownOptionSelected,
                        ]}
                        onPress={() => handleWeightSelect(option)}
                        activeOpacity={0.7}>
                        <ThemedText
                          style={[
                            styles.dropdownOptionText,
                            weight === option && styles.dropdownOptionTextSelected,
                          ]}>
                          {option} grams
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </ThemedView>
                </Pressable>
              </Pressable>
            </Modal>
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Thickness *
            </ThemedText>
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setShowThicknessDropdown(true)}
              activeOpacity={0.7}>
              <ThemedText
                style={[
                  styles.dropdownText,
                  !thickness && styles.dropdownPlaceholder,
                ]}>
                {thickness || '3 PLY'}
              </ThemedText>
              <ThemedText style={styles.dropdownArrow}>▼</ThemedText>
            </TouchableOpacity>

            <Modal
              visible={showThicknessDropdown}
              transparent
              animationType="fade"
              onRequestClose={() => setShowThicknessDropdown(false)}>
              <Pressable
                style={styles.modalOverlay}
                onPress={() => setShowThicknessDropdown(false)}>
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <ThemedView style={styles.dropdownOptions}>
                    {THICKNESS_OPTIONS.map((option) => (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.dropdownOption,
                          thickness === option && styles.dropdownOptionSelected,
                        ]}
                        onPress={() => handleThicknessSelect(option)}
                        activeOpacity={0.7}>
                        <ThemedText
                          style={[
                            styles.dropdownOptionText,
                            thickness === option && styles.dropdownOptionTextSelected,
                          ]}>
                          {option}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </ThemedView>
                </Pressable>
              </Pressable>
            </Modal>
          </ThemedView>

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.7}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText type="defaultSemiBold" style={styles.submitButtonText}>
                Create Product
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
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#11181C',
  },
  dropdown: {
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: 16,
    color: '#11181C',
  },
  dropdownPlaceholder: {
    color: '#999',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#11181C',
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownOptions: {
    borderRadius: 12,
    minWidth: 200,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  dropdownOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(10, 126, 164, 0.1)',
  },
  dropdownOptionSelected: {
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
  },
  dropdownOptionText: {
    fontSize: 16,
    color: '#11181C',
  },
  dropdownOptionTextSelected: {
    color: '#0a7ea4',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
  },
});
