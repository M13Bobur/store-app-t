import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarcodeScanner from '../../components/BarcodeScanner';
import client, { REFRESH_TOKEN_MUTATION } from '../../lib/apolloClient'; // client import qilindi

// GraphQL query
const GET_PRODUCTS = gql`
  query Products {
    products {
      id
      name
      sale_price
      stock
      image
      barcode
    }
  }
`;

const imageMap = {
  'products/cartreader.png': require('../../assets/products/cartreader.png'),
  'products/telefon.png': require('../../assets/products/telefon.png'),
  'products/naushnik.png': require('../../assets/products/naushnik.png'),
  'products/steklo.png': require('../../assets/products/steklo.png'),
  'products/kabel.png': require('../../assets/products/kabel.png'),
  'products/chixol.png': require('../../assets/products/chixol.png'),
  'products/default.png': require('../../assets/products/default.png'),
  'products/fleshka.png': require('../../assets/products/fleshka.png'),
  'products/mishka.png': require('../../assets/products/mishka.png'),
  'products/powerbank.png': require('../../assets/products/powerbank.png'),
  'products/zaryadnik.png': require('../../assets/products/zaryadnik.png'),
};

export default function HomeScreen() {
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchModalVisible, setSearchModalVisible] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [showToast, setShowToast] = useState(false);
  const inputRef = useRef(null);

  // Backenddan mahsulotlarni olish
  const { data, loading, error, refetch } = useQuery(GET_PRODUCTS, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });

  console.log('GET_PRODUCTS javobi:', { data, error, loading });

  // Xatolarni boshqarish va refresh sinash
  const handleAuthError = async () => {
    if (error && (error.message.includes('Unauthorized') || error.message.includes('token'))) {
      console.log('🔄 GET_PRODUCTS Unauthorized, refresh boshlanmoqda...');
      try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');
        if (!refreshToken) {
          console.warn('❌ Refresh token yo‘q, login sahifasiga');
          await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
          return false;
        }

        const { data: refreshData, errors } = await client.mutate({
          mutation: REFRESH_TOKEN_MUTATION,
          variables: { input: { refreshToken } },
          context: { headers: { 'Content-Type': 'application/json' } },
        });

        console.log('Refresh javobi:', { refreshData, errors });

        if (errors || !refreshData?.refresh?.access_token) {
          console.warn('⚠️ Token yangilash muvaffaqiyatsiz');
          await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
          return false;
        }

        const newAccess = refreshData.refresh.access_token;
        console.info('✅ Yangi access token olindi:', newAccess.substring(0, 20) + '...');
        await AsyncStorage.setItem('accessToken', newAccess);

        // So'rovni qayta yuborish
        await refetch();
        return true;
      } catch (err) {
        console.error('Refresh xatosi:', err);
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
        return false;
      }
    }
    return false;
  };

  // Xato bo'lsa refresh sinash
  React.useEffect(() => {
    if (error) {
      handleAuthError();
    }
  }, [error]);

  const filteredProducts = (data?.products || []).filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const showTempToast = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 1000);
  };

  const handleAddProduct = (item) => {
    if (selectedProducts.some((f) => f.id === item.id)) return;
    setSelectedProducts((prev) => [...prev, item]);
    showTempToast();
  };

  const renderSelectedItem = ({ item }) => (
    <View style={[styles.listItem, { backgroundColor: '#fff' }]}>
      <Image
        source={imageMap[item.image] ? imageMap[item.image] : { uri: item.image }}
        style={{ width: 60, height: 60, borderRadius: 10, marginRight: 15 }}
      />
      <View>
        <Text style={styles.listItemText}>{item.name}</Text>
        <Text style={{ color: '#777' }}>Narxi: {item.sale_price} so‘m</Text>
        <Text style={{ color: item.stock > 0 ? 'green' : 'red' }}>
          {item.stock > 0 ? 'Mavjud' : 'Tugagan'}
        </Text>
      </View>
    </View>
  );

  const renderModalProductItem = ({ item }) => (
    <View style={[styles.listItem, styles.modalItem]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Image
          source={imageMap[item.image] ? imageMap[item.image] : { uri: item.image }}
          style={{ width: 50, height: 50, borderRadius: 8, marginRight: 10 }}
        />
        <View>
          <Text style={styles.listItemText}>{item.name}</Text>
          <Text style={{ color: '#777' }}>{item.sale_price} so‘m</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => handleAddProduct(item)}
      >
        <Text style={{ color: '#fff' }}>Qo‘shish</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#007acc" />
        <Text>Yuklanmoqda...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loader}>
        <Text style={{ color: 'red' }}>
          Xatolik yuz berdi: {error.message}
        </Text>
        <TouchableOpacity onPress={() => refetch()}>
          <Text style={{ color: '#007acc', marginTop: 10 }}>Qayta urinish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView style={styles.container}>
        {isScannerVisible && (
          <View style={styles.scannerContainer}>
            <BarcodeScanner
              onScan={(data) => {
                const found = data?.products?.find((f) => f.barcode === data);
                if (found && !selectedProducts.some((f) => f.id === found.id)) {
                  setSelectedProducts((prev) => [...prev, found]);
                }
                setScannerVisible(false);
              }}
              onClose={() => setScannerVisible(false)}
            />
          </View>
        )}

        {/* Tanlangan mahsulotlar */}
        {selectedProducts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="file-tray-outline" size={80} color="#ccc" />
            <Text style={{ color: '#aaa', marginTop: 10, fontSize: 16 }}>
              Hozircha mahsulot tanlanmagan
            </Text>
          </View>
        ) : (
          <FlatList
            data={selectedProducts}
            renderItem={renderSelectedItem}
            keyExtractor={(item) => item.id.toString()}
            ListHeaderComponent={
              <Text style={styles.listHeader}>Tanlangan mahsulotlar</Text>
            }
          />
        )}

        {/* Pastdagi qidiruv + skaner */}
        <View style={styles.searchContainer}>
          <TouchableOpacity
            style={styles.searchInputButton}
            onPress={() => setSearchModalVisible(true)}
          >
            <Text style={{ color: '#555' }}>Mahsulot qidirish...</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => {
              Keyboard.dismiss();
              setScannerVisible(!isScannerVisible);
            }}
          >
            <Ionicons name="barcode-outline" size={26} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Toast */}
        {showToast && (
          <View style={styles.toast}>
            <Text style={{ color: '#fff' }}>Mahsulot qo‘shildi</Text>
          </View>
        )}

        {/* Qidiruv modal */}
        <Modal
          animationType="slide"
          transparent={false}
          visible={isSearchModalVisible}
          onShow={() => inputRef.current?.focus()}
          onRequestClose={() => setSearchModalVisible(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <View style={styles.modalSearchContainer}>
              <TextInput
                ref={inputRef}
                style={styles.modalSearchInput}
                placeholder="Mahsulot qidirish..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setSearchModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={filteredProducts}
              renderItem={renderModalProductItem}
              keyExtractor={(item) => item.id.toString()}
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1, marginTop: 10 }}
            />

            {showToast && (
              <View style={[styles.toast, { position: 'absolute', zIndex: 9999 }]}>
                <Text style={{ color: '#fff' }}>Mahsulot qo‘shildi</Text>
              </View>
            )}
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', marginTop: 40 },
  scannerContainer: { height: '35%', margin: 10 },
  listHeader: {
    fontSize: 22,
    fontWeight: 'bold',
    padding: 15,
    backgroundColor: '#2da2e6ff',
    color: '#fff',
  },
  listItem: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalItem: { justifyContent: 'space-between' },
  addButton: { backgroundColor: '#28a745', padding: 8, borderRadius: 6 },
  listItemText: { fontSize: 18 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fafafa',
  },
  searchInputButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    justifyContent: 'center',
    backgroundColor: '#f9f9f9',
    marginRight: 10,
  },
  scanButton: { backgroundColor: '#007acc', padding: 12, borderRadius: 10 },
  modalSearchContainer: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#eee' },
  modalSearchInput: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 10, fontSize: 16, backgroundColor: '#f9f9f9' },
  modalCloseButton: { marginLeft: 10, backgroundColor: '#007acc', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, height: 50, alignItems: 'center', justifyContent: 'center' },
  toast: {
    position: 'absolute',
    bottom: 120,
    left: '20%',
    right: '20%',
    padding: 10,
    backgroundColor: '#333',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 50 },
});