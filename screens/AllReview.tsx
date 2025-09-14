import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    SafeAreaView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env';
import { useIsFocused } from '@react-navigation/native';


interface Review {
    _id: string;
    restaurantId: string;
    restaurantName: string;
    restaurantImage: string;
    userId: string;
    userName: string;
    userAvatar: string;
    rating: number;
    comment: string;
    photo: string;
    createdAt: string;
}

const AllReview: React.FC = ({ navigation }: any) => {
    const [activeItemId, setActiveItemId] = useState<string | null>(null);
    const [reviewData, setReviewData] = useState<Review[]>([]);
    const isFocused = useIsFocused();

    const fetchReviews = async () => {
        try {
            const uid = await AsyncStorage.getItem('userId');
            if (!uid) return;

            const res = await axios.get(`${API_URL}/api/review/user/${uid}`);
            setReviewData(res.data as Review[]);
        } catch (error) {
            console.error('❌ Lỗi khi tải bài đánh giá:', error);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, []);

    useEffect(() => {
        if (isFocused) {
            fetchReviews();
        }
    }, [isFocused]);

    const renderStars = (rating: number) => {
        return Array.from({ length: 5 }, (_, index) => (
            <Ionicons
                key={index}
                name="star"
                size={14}
                color={index < rating ? '#FFD700' : '#E5E5E5'}
                style={{ marginRight: 2 }}
            />
        ));
    };

    const handleActionPress = (action: string, reviewId: string) => {
        const review = reviewData.find(r => r._id === reviewId);

        if (!review) {
            console.warn('Không tìm thấy đánh giá tương ứng để thực hiện hành động.');
            setActiveItemId(null);
            return;
        }

        if (action === 'edit') {
            navigation.navigate('Feedback', {
                restaurantId: review.restaurantId || '',
                restaurantName: review.restaurantName || 'Nhà hàng chưa rõ',
                restaurantImage: review.restaurantImage || '',
                mode: 'edit',
                review
            });
        }

        if (action === 'delete') {
            Alert.alert(
                "Xác nhận",
                "Bạn có chắc muốn xoá bài đánh giá này?",
                [
                    { text: "Huỷ", style: "cancel" },
                    {
                        text: "Xoá",
                        onPress: async () => {
                            try {
                                await axios.delete(`${API_URL}/api/review/${reviewId}`);
                                setReviewData(prev => prev.filter(r => r._id !== reviewId));
                            } catch (err) {
                                console.error('❌ Lỗi khi xoá đánh giá:', err);
                            } finally {
                                setActiveItemId(null);
                            }
                        },
                        style: "destructive"
                    }
                ]
            );

        } else {
            setActiveItemId(null);
        }
    };



    const ActionMenu = ({ reviewId }: { reviewId: string }) => (
        <View style={styles.actionMenu}>
            <TouchableOpacity
                style={styles.actionItem}
                onPress={() => handleActionPress('edit', reviewId)}
            >
                <Text style={styles.actionText}>Chỉnh sửa bài đánh giá</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={styles.actionItem}
                onPress={() => handleActionPress('delete', reviewId)}
            >
                <Text style={[styles.actionText, { color: '#FF6B6B' }]}>Xóa bài đánh giá</Text>
            </TouchableOpacity>
        </View>
    );

    const renderReviewItem = (review: Review) => (
        <View key={review._id} style={styles.reviewCard}>
            <View style={styles.header}>
                <View style={styles.titleContainer}>
                    <Text style={styles.title}>{review.restaurantName}</Text>
                    <Text style={styles.subtitle}>Cửa hàng bán đồ tráng miệng</Text>
                </View>
                <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => setActiveItemId(activeItemId === review._id ? null : review._id)}
                >
                    <Ionicons name="ellipsis-horizontal" size={20} color="#666" />
                </TouchableOpacity>
            </View>

            {activeItemId === review._id && <ActionMenu reviewId={review._id} />}

            <View style={styles.ratingContainer}>
                <View style={styles.starsContainer}>
                    {renderStars(review.rating)}
                </View>
                <Text style={styles.timeText}>{review.createdAt}</Text>
            </View>

            <Text style={styles.comment}>{review.comment}</Text>

            {review.photo && (
                <View style={styles.imageContainer}>
                    <Image
                        source={{ uri: review.photo }}
                        style={styles.reviewImage}
                        resizeMode="cover"
                    />
                </View>
            )}

            <View style={styles.footer}>
                <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="heart-outline" size={18} color="#666" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <Text style={styles.actionButtonText}>Nhận xem giữ để bày tỏ cảm xúc</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.headerBar}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('CustomerTabs', { screen: 'Profile' })}
                >
                    <Ionicons name="chevron-back" size={24} color="#3971b8" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Bài đánh giá</Text>
                <View style={styles.placeholder} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {reviewData.map(renderReviewItem)}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    headerBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 20,
        backgroundColor: '#f8eba8',
        borderBottomWidth: 1,
        borderBottomColor: '#a8b874',
    },
    backButton: {
        padding: 4,
        paddingTop: 16,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '600',
        color: '#3971b8',
        paddingTop: 16,
    },
    placeholder: {
        width: 32,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingVertical: 8,
    },
    reviewCard: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    titleContainer: {
        flex: 1,
        marginRight: 12,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#3971b8',
        lineHeight: 22,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    moreButton: {
        padding: 4,
    },
    actionMenu: {
        backgroundColor: '#F8F9FA',
        borderRadius: 8,
        marginBottom: 12,
        overflow: 'hidden',
    },
    actionItem: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5E5',
    },
    actionText: {
        fontSize: 14,
        color: '#333',
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    starsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeText: {
        fontSize: 12,
        color: '#999',
    },
    comment: {
        fontSize: 14,
        color: '#333',
        lineHeight: 20,
        marginBottom: 12,
    },
    imageContainer: {
        marginBottom: 12,
    },
    reviewImage: {
        width: '100%',
        height: 200,
        borderRadius: 8,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 16,
    },
    actionButtonText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 4,
    },
});

export default AllReview;