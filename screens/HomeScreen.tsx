import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  Image,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env';

interface Restaurant {
  _id: string;
  name: string;
  area: string;
  type: 'cafe' | 'restaurant';
  status: 'visible' | 'hidden';
  image: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  createdDate: string;
  open: string;
  rating: number;
  reviewCount: number;
}

import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Loading: undefined;
  CustomerTabs: undefined;
  AdminTabs: undefined;
  Review: undefined;
  Feedback: undefined;
  Edit: undefined;
  Details: { restaurant: Restaurant };
};

type NavigationProp = StackNavigationProp<RootStackParamList, 'CustomerTabs'>;


const HomeScreen = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation<NavigationProp>();
  const [topRated, setTopRated] = useState<Restaurant[]>([]);
  const [user, setUser] = useState({
    username: '',
  });

  const areas = [
    "All",
    "Quận 1",
    "Quận 2",
    "Quận 3",
    "Quận 4",
    "Quận 5",
    "Quận 6",
    "Quận 7",
    "Quận 8",
    "Quận 11",
    "Quận 10",
    "Quận 12",
    "Phú Nhuận",
    "Bình Thạnh",
    "Gò Vấp",
    "Tân Bình",
    "Thủ Đức",
    "Bình Tân",
    "Tân Phú",
  ];

  const [selectedArea, setSelectedArea] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'restaurant' | 'cafe'>('restaurant');
  const filteredRestaurants = restaurants.filter((r) => {
    const matchType = r.type === activeTab;
    const matchArea = selectedArea === 'All' || r.area === selectedArea;
    const matchSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase());

    return matchType && matchArea && matchSearch;
  });

  useEffect(() => {
    const fetchUser = async () => {
      const id = await AsyncStorage.getItem('userId');
      if (!id) return;

      try {
        const res = await fetch(`${API_URL}/api/user/get-profile/${id}`);
        const data = await res.json();

        if (res.ok) {
          setUser({
            username: data.username || '',
          });
        } else {
          Alert.alert("Lỗi", data.message || "Không thể lấy dữ liệu người dùng");
        }
      } catch (err) {
        console.error("Lỗi khi lấy dữ liệu người dùng:", err);
      }
    };

    fetchUser();
  }, []);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const res = await fetch(`${API_URL}/api/restaurants`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setRestaurants(data);
        } else {
          console.warn("❌ API không trả về mảng");
        }
      } catch (error) {
        console.error("❌ Lỗi khi fetch restaurant:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  useEffect(() => {
    const fetchTopRated = async () => {
      try {
        const res = await fetch(`${API_URL}/api/restaurants/top-rated`);
        const data = await res.json();
        setTopRated(data);
      } catch (err) {
        console.error("❌ Lỗi fetch top rated:", err);
      }
    };

    fetchTopRated();
  }, []);


  return (
    <ScrollView style={styles.container}>
      <View style={styles.locationSearch}>
        <View style={styles.locationHeader}>
          <View>
            <Text style={styles.locationTitle}>Hi, {user.username} 👋</Text>
            <View style={styles.locationRow}>
              <Text style={styles.locationText}>Hôm nay bạn muốn đi đâu? </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.bellButton}>
            <Ionicons name="notifications-outline" size={24} color="#3971b8" />
          </TouchableOpacity>
        </View>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color="#3971b8" />
            <TextInput
              placeholder="Tìm kiếm"
              style={styles.input}
              value={searchQuery}
              onChangeText={(text) => setSearchQuery(text)}
            />
          </View>
          <TouchableOpacity style={styles.customIconButton}>
            <Ionicons name="options-outline" size={22} color="#3971b8" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Ưu đãi đặt biệt</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bannerScroll}>
          <Image source={require('../assets/special1.png')} style={styles.banner} />
          <Image source={require('../assets/special2.png')} style={styles.banner} />
          <Image source={require('../assets/special3.png')} style={styles.banner} />
        </ScrollView>

        {/* Rating */}
        <View>
          <Text style={styles.sectionTitle}>🏆  Địa điểm được đánh giá cao</Text>
          <FlatList
            data={topRated}
            keyExtractor={(item) => item._id}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => navigation.navigate("Details", { restaurant: item })}
              >
                <View style={styles.ratingSection}>
                  <Image source={{ uri: item.image }} style={styles.image} />
                  <View style={styles.cardContent}>
                    <Text style={styles.category}>Trending Places</Text>
                    <View style={styles.row}>
                      <Text style={styles.title}>{item.name}</Text>
                    </View>
                    <Text style={styles.author}>in {item.area}</Text>
                    <View style={styles.row}>
                      <View style={styles.stars}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Icon
                            key={i}
                            name="star"
                            size={14}
                            color={i < item.rating ? '#f7c844' : '#ddd'}
                            style={{ marginRight: 2 }}
                          />
                        ))}
                      </View>
                      <View style={styles.reviewBox}>
                        <Icon name="user" size={12} color="#aaa" />
                        <Text style={styles.reviewText}> {item.reviewCount}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 20 }}>
          {areas.map((area) => (
            <TouchableOpacity
              key={area}
              onPress={() => setSelectedArea(area)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                backgroundColor: selectedArea === area ? '#3971b8' : '#eee',
                borderRadius: 20,
                marginRight: 8,
              }}
            >
              <Text style={{ color: selectedArea === area ? '#fff' : '#333', fontWeight: '600' }}>
                {area}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.improvedTabContainer}>
          <TouchableOpacity
            style={[
              styles.improvedTabButton,
              activeTab === 'restaurant' && styles.improvedActiveTabButton,
            ]}
            onPress={() => setActiveTab('restaurant')}
          >
            <Text style={[
              styles.improvedTabText,
              activeTab === 'restaurant' && styles.improvedActiveTabText
            ]}>
              Nhà hàng
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.improvedTabButton,
              activeTab === 'cafe' && styles.improvedActiveTabButton,
            ]}
            onPress={() => setActiveTab('cafe')}
          >
            <Text style={[
              styles.improvedTabText,
              activeTab === 'cafe' && styles.improvedActiveTabText
            ]}>
              Quán coffee
            </Text>
          </TouchableOpacity>
        </View>
        {filteredRestaurants.map((item) => (
          <TouchableOpacity
            key={item._id}
            style={styles.restaurantCard}
            onPress={() => navigation.navigate('Details', { restaurant: item })}
          >
            <Image
              source={item.image ? { uri: item.image } : require('../assets/loading.png')}
              style={styles.restaurantImage}
            />
            <View style={styles.restaurantInfo}>
              <Text style={styles.restaurantName}>{item.name}</Text>
              <Text style={styles.restaurantDetail}>{item.address}</Text>
              <Text style={styles.restaurantDetail}>{item.open}</Text>
              <Text style={styles.restaurantDetail}>
                ⭐ {item.rating} · 📍 {item.reviewCount}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fbfcee',
  },
  locationSearch: {
    flex: 1,
    width: "100%",
    height: 180,
    backgroundColor: "#3971b8",
    borderRadius: 0,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    position: "absolute",
    top: 0,
    justifyContent: "center",
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderColor: "#c8d69b",
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  content: {
    marginTop: 170,
    paddingHorizontal: 20,

  },
  locationRow: {
    flexDirection: 'row',
    borderRadius: 12,
    marginTop: 6,
  },
  locationTitle: {
    color: '#fbfcee',
    fontWeight: '400',
    fontSize: 14,
  },
  locationText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 14,
  },
  searchBox: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    height: 50,
    width: "84%"
  },
  input: {
    flex: 1,
    color: '#3971b8',
  },
  bellButton: {
    backgroundColor: '#f8eba8',
    padding: 10,
    borderRadius: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  customIconButton: {
    marginLeft: 12,
    backgroundColor: '#f8eba8',
    padding: 10,
    borderRadius: 12,
  },
  bannerScroll: {
    marginTop: 5,
  },
  banner: {
    width: 280,
    height: 140,
    borderRadius: 16,
    marginRight: 12,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 18,
    marginTop: 20,
    marginBottom: 8,
    color: "#3971b8"
  },
  titlePlace: {
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 8,
    color: "#3971b8"
  },
  dealSection: {
    backgroundColor: "#f8eba8",
    padding: 10,
    borderRadius: 8,
  },
  dealCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    padding: 8
  },
  dealImage: {
    width: '100%',
    height: 100,
    borderRadius: 10,
    marginBottom: 8,
  },
  discountBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#a8b874',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    zIndex: 1,
  },
  dealDiscount: {
    color: '#fff', fontWeight: 'bold', fontSize: 12
  },
  dealTitle: {
    fontWeight: '600',
    fontSize: 12,
    color: '#333',
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row', alignItems: 'center', marginTop: 4
  },
  dealPrice: {
    color: '#a8b874',
    fontWeight: 'bold',
    fontSize: 12,
    paddingRight: 5,
  },
  originalPrice: {
    textDecorationLine: 'line-through',
    color: '#999',
    fontSize: 12,
  },
  restaurantCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginVertical: 4,
    borderRadius: 12,
    elevation: 2,
    padding: 8,
    alignItems: 'center',
  },
  restaurantImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  restaurantInfo: {
    marginLeft: 12,
    flex: 1,
  },
  restaurantName: {
    color: '#3971b8',
    fontWeight: 'bold',
    fontSize: 16,
  },
  restaurantDetail: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  //rating
  ratingSection: {
    marginRight: 10,
  },
  image: {
    width: '100%',
    height: 140,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  cardContent: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: -20,
    marginHorizontal: 10,
    zIndex: 1,
  },
  category: {
    fontSize: 12,
    color: '#aaa',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#a8b874',
    flex: 1,
    flexWrap: 'wrap',
  },
  time: {
    fontSize: 12,
    color: '#aaa',
    marginLeft: 8,
  },
  author: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  stars: {
    flexDirection: 'row',
    marginTop: 8,
  },
  reviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f4f8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 8,
  },
  reviewText: {
    fontSize: 11,
    color: '#666',
  },
  improvedTabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 16,
    marginHorizontal: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 30,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },

  improvedTabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },

  improvedActiveTabButton: {
    backgroundColor: '#3971b8',
    shadowColor: '#3971b8',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },

  improvedTabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666666',
  },

  improvedActiveTabText: {
    color: '#ffffff',
    fontWeight: '700',
  },

  gradientTabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 16,
    marginHorizontal: 20,
    backgroundColor: '#ffffff',
    borderRadius: 30,
    padding: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },

  gradientTabButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  gradientActiveTab: {
    backgroundColor: 'linear-gradient(135deg, #3971b8 0%, #2c5aa0 100%)',
  }

});
// #c8d69b Tea Green
// #a8b874
// #f6e6a5 Vanilla
//rgb(249, 242, 207)
// #f8eba8
// #3971b8 Celtic Blue
// #fbfcee Ivory
// #343b1b Drab Dark Brown