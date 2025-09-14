import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    Image,
    TouchableOpacity,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import axios from 'axios';
import Icon from 'react-native-vector-icons/FontAwesome';
import { API_URL } from '@env';
import { useIsFocused } from '@react-navigation/native';

export type RootStackParamList = {
    Login: undefined;
    Register: undefined;
    Loading: undefined;
    CustomerTabs: undefined;
    AdminTabs: undefined;
    Review: { restaurantId: string; restaurant: any };
    Feedback: {
        restaurantId: string;
        restaurantName: string;
        restaurantImage: string;
    };
    Edit: undefined;
    Details: { restaurant: any };
};

interface Review {
    _id: string;
    userName: string;
    userAvatar: string;
    rating: number;
    comment: string;
    photo?: string;
    createdAt: string;
}

interface ReviewSummary {
    totalReviews: number;
    averageRating: string;
}

interface ReviewStats {
    count: Record<number, number>;
    percentage: Record<string, string>;
}

type ReviewRouteProp = RouteProp<RootStackParamList, 'Review'>;

const ReviewScreen = ({ navigation }: any) => {
    const route = useRoute<ReviewRouteProp>();
    const { restaurantId, restaurant } = route.params;
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [reviews, setReviews] = useState<Review[]>([]);
    const [averageRating, setAverageRating] = useState('0.0');
    const [reviewCount, setReviewCount] = useState(0);
    const [ratingsDistribution, setRatingsDistribution] = useState<{ stars: number; percent: number }[]>([]);
    const [loading, setLoading] = useState(false);
    const isFocused = useIsFocused();

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const res = await axios.get<Review[]>(`${API_URL}/api/review/${restaurantId}`);
            setReviews(res.data);
        } catch (error) {
            console.error('❌ Lỗi khi lấy review:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchSummary = async () => {
        try {
            const res = await axios.get<ReviewSummary>(`${API_URL}/api/review/${restaurantId}/summary`);
            setAverageRating(res.data.averageRating);
            setReviewCount(res.data.totalReviews);
        } catch (err) {
            console.error('❌ Lỗi khi lấy thống kê trung bình:', err);
        }
    };

    const fetchStats = async () => {
        try {
            const res = await axios.get<ReviewStats>(`${API_URL}/api/review/${restaurantId}/stats`);
            const distribution = Object.entries(res.data.percentage).map(([stars, percent]) => ({
                stars: parseInt(stars),
                percent: parseFloat(percent),
            })).sort((a, b) => b.stars - a.stars);
            setRatingsDistribution(distribution);
        } catch (err) {
            console.error('❌ Lỗi khi lấy phân bố sao:', err);
        }
    };

    useEffect(() => {
        if (isFocused) {
            fetchReviews();
            fetchSummary();
            fetchStats();
        }
    }, [isFocused]);

    useEffect(() => {
        const fetchReviews = async () => {
            try {
                const res = await axios.get<Review[]>(`${API_URL}/api/review/${restaurantId}`);
                setReviews(res.data);
            } catch (err) {
                console.error('❌ Lỗi khi lấy review:', err);
            }
        };
        if (restaurantId) fetchReviews();
    }, [restaurantId]);

    const filteredReviews =
        selectedFilter === 'All'
            ? reviews
            : reviews.filter((item) => item.rating === parseInt(selectedFilter));

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                const res = await axios.get<ReviewSummary>(`${API_URL}/api/review/${restaurantId}/summary`);
                setAverageRating(res.data.averageRating);
                setReviewCount(res.data.totalReviews);
            } catch (err) {
                console.error('❌ Lỗi khi lấy thống kê trung bình:', err);
            }
        };

        const fetchStats = async () => {
            try {
                const res = await axios.get<ReviewStats>(`${API_URL}/api/review/${restaurantId}/stats`);
                const distribution = Object.entries(res.data.percentage).map(([stars, percent]) => ({
                    stars: parseInt(stars),
                    percent: parseFloat(percent),
                })).sort((a, b) => b.stars - a.stars);
                setRatingsDistribution(distribution);
            } catch (err) {
                console.error('❌ Lỗi khi lấy phân bố sao:', err);
            }
        };

        if (restaurantId) {
            fetchSummary();
            fetchStats();
        }
    }, [restaurantId]);

    return (
        <View style={styles.container}>

            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.navigate('Details', { restaurant })}
                >
                    <Icon name="chevron-left" size={16} color="#3971b8" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => navigation.navigate('Feedback', {
                        restaurantId: restaurant._id,
                        restaurantName: restaurant.name,
                        restaurantImage: restaurant.image,
                    })}
                >
                    <Icon name="pencil" size={16} color="#3971b8" />
                </TouchableOpacity>


            </View>
            <View style={styles.summary}>
                <Text style={styles.averageRating}>{averageRating}</Text>
                <View style={styles.stars}>
                    <Icon name="star" size={25} color="#e6c44f" />
                </View>
                <Text style={styles.reviewCount}>{reviewCount} reviews</Text>
            </View>
            {ratingsDistribution.map((item) => (
                <View key={item.stars} style={styles.ratingRow}>
                    <Text>{item.stars} </Text>
                    <Icon name="star" size={14} color="#e6c44f" />
                    <View style={styles.progressBarBackground}>
                        <View
                            style={[styles.progressBar, { width: `${item.percent}%` }]}
                        />
                    </View>
                    <Text style={{ color: '#343b1b', fontWeight: 'bold' }}>{item.percent}%</Text>
                </View>
            ))}

            <View style={styles.filterRow}>
                {['All', '5', '4', '3', '2', '1'].map((filter) => (
                    <TouchableOpacity
                        key={filter}
                        style={[
                            styles.filterButton,
                            selectedFilter === filter && styles.selectedFilterButton,
                        ]}
                        onPress={() => setSelectedFilter(filter)}
                    >
                        <Text
                            style={[
                                styles.filterText,
                                selectedFilter === filter && styles.selectedFilterText,
                            ]}
                        >
                            {filter === 'All' ? 'All' : `★ ${filter}`}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Danh sách review */}
            {filteredReviews.length === 0 ? (
                <View style={{ alignItems: 'center', marginTop: 40 }}>
                    <Text style={styles.noReviewText}>No reviews found</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredReviews}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item }) => (
                        <View style={styles.reviewCard}>
                            <View style={styles.userInfo}>
                                <Image source={{ uri: item.userAvatar }} style={styles.avatar} />
                                <View style={styles.userDetail}>
                                    <Text style={styles.name}>{item.userName}</Text>
                                    <Text style={styles.date}>
                                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                                    </Text>
                                </View>
                                <Icon name="star" size={16} color="#e6c44f" />
                                <Text style={{ marginLeft: 4 }}>{item.rating}</Text>
                            </View>
                            <Text style={styles.comment}>{item.comment}</Text>
                            {item.photo && (
                                <Image source={{ uri: item.photo }} style={styles.reviewImage} />
                            )}
                        </View>
                    )}
                />
            )}
        </View>
    );
}

export default ReviewScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fbfcee', padding: 20 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
    },
    backButton: {
        backgroundColor: '#f8eba8',
        padding: 14,
        borderRadius: 25,
    },
    editButton: {
        backgroundColor: '#f8eba8',
        padding: 14,
        borderRadius: 25,
    },
    title: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
    summary: { alignItems: 'center' },
    averageRating: { fontSize: 40, fontWeight: 'bold', color: '#3971b8', backgroundColor: '#f8eba8', padding: 12, borderRadius: 30 },
    stars: { flexDirection: 'row', marginVertical: 4 },
    reviewCount: { color: 'gray' },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 4,
        gap: 8,
    },
    progressBarBackground: {
        flex: 1,
        height: 6,
        backgroundColor: '#e0ebc9',
        borderRadius: 4,
        marginHorizontal: 8,
    },
    progressBar: {
        height: 6,
        backgroundColor: '#a8b874',
        borderRadius: 4,
    },
    filterRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 16,
    },
    filterButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#e0ebc9',
        borderRadius: 20,
    },
    filterText: { color: '#333', fontWeight: '500' },
    reviewCard: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        // iOS shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        // Android shadow
        elevation: 3,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    avatar: { width: 40, height: 40, borderRadius: 20 },
    userDetail: { flex: 1 },
    name: { fontWeight: 'bold' },
    date: { color: 'gray', fontSize: 12 },
    comment: { fontSize: 14, color: '#333' },
    reviewImage: {
        width: '100%',
        height: 180,
        borderRadius: 8,
        marginTop: 8,
    },
    selectedFilterButton: {
        backgroundColor: '#f8eba8',
        borderRadius: 16,
    },
    selectedFilterText: {
        color: '#3971b8',
        fontWeight: 'bold',
    },
    noReviewText: {
        textAlign: 'center',
        marginTop: 40,
        fontSize: 16,
        color: '#999',
    }

});