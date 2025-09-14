import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import Icon from "react-native-vector-icons/FontAwesome";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import HomeScreen from "../screens/HomeScreen";
import LoadingScreen from "../screens/LoadingScreen";
import ProfileScreen from "../screens/ProfileScreen";
import DetailsScreen from "../screens/DetailsScreen";
import ReviewScreen from "../screens/ReviewScreen";
import FeedbackScreen from "../screens/FeedbackScreen";
import GetLocation from "../screens/GetLocation";
import SaveLocation from "../screens/SaveLocation";
import EditProfileScreen from "../screens/EditProfile";
import DashboardAdmin from "../screens/DashboardAdmin";
import RestaurantManage from "../screens/RestaurantManage";
import ReviewManagement from "../screens/ReviewManagement";
import UserManagement from "../screens/UserManagement";
import ChangePassword from "../screens/ChangePassword";
import AllReview from "../screens/AllReview";
import BookingPage from "../screens/BookingPage";
import BookingHistory from "../screens/BookingHistory";
import BookingDashboard from "../screens/BookingDashboard";
import BookingManagement from "../screens/BookingManagement";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// 👉 Bottom tab cho CUSTOMER
const CustomerTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ color, size }) => {
        const icons: any = {
          Home: "home",
          Profile: "user",
          History: "history",
          Save: "bookmark",
          Bookings: "history",
        };
        return <Icon name={icons[route.name]} size={20} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="History" component={GetLocation} />
    <Tab.Screen name="Save" component={SaveLocation} />
    <Tab.Screen name="Bookings" component={BookingHistory} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

// 👉 Bottom tab cho ADMIN
const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ color, size }) => {
        const icons: any = {
          Dashboard: "dashboard",
          Manage: "dashboard",
          ReviewManage: "dashboard",
          UserManagement: "dashboard",
        };
        return <Icon name={icons[route.name]} size={20} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Dashboard" component={DashboardAdmin} />
    <Tab.Screen name="Manage" component={RestaurantManage} />
    <Tab.Screen name="ReviewManage" component={ReviewManagement} />
    <Tab.Screen name="UserManagement" component={UserManagement} />
  </Tab.Navigator>
);
// 👉 Bottom tab cho BOOKING STAFF
const BookingStaffTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ color, size }) => {
        const icons: any = {
          Dashboard: "dashboard",
          Manage: "dashboard",
        };
        return <Icon name={icons[route.name]} size={20} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Dashboard" component={BookingDashboard} />
    <Tab.Screen name="Manage" component={BookingManagement} />
  </Tab.Navigator>
);


const AppNavigator = () => (
  <NavigationContainer>
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Loading" component={LoadingScreen} />
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen name="BookingStaffTabs" component={BookingStaffTabs} />
      <Stack.Screen name="Review" component={ReviewScreen} />
      <Stack.Screen name="Feedback" component={FeedbackScreen} />
      <Stack.Screen name="Edit" component={EditProfileScreen} />
      <Stack.Screen name="AllReview" component={AllReview} />
      <Stack.Screen name="ChangePassword" component={ChangePassword} />
      <Stack.Screen name="Details" component={DetailsScreen} />
      <Stack.Screen name="Booking" component={BookingPage} />
    </Stack.Navigator>
  </NavigationContainer>
);

export default AppNavigator;
