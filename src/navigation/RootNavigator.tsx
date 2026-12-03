import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./types";
import { theme } from "../theme";
import { MainTabs } from "../screens/MainTabs";
import { ToolScreen } from "../screens/ToolScreen";
import { CoffeeFormScreen } from "../screens/CoffeeFormScreen";
import { CoffeeDetailScreen } from "../screens/CoffeeDetailScreen";
import { RoasterDetailScreen } from "../screens/RoasterDetailScreen";
import { RoasterFormScreen } from "../screens/RoasterFormScreen";
import { BrewDetailScreen } from "../screens/BrewDetailScreen";
import { BrewFormScreen } from "../screens/BrewFormScreen";
import { RecipeScreen } from "../screens/RecipeScreen";
import { RecipeEditScreen } from "../screens/RecipeEditScreen";
import { AdvisorResultScreen } from "../screens/AdvisorResultScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.bg },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.bg },
      }}
    >
      <Stack.Screen name="Main" component={MainTabs} options={{ title: "Brewlog", headerShown: false }} />
      <Stack.Screen name="Tool" component={ToolScreen} options={{ title: "Tool", headerShown: false }} />
      <Stack.Screen name="CoffeeForm" component={CoffeeFormScreen} options={{ title: "Coffee", headerShown: false }} />
      <Stack.Screen name="CoffeeDetail" component={CoffeeDetailScreen} options={{ title: "Coffee", headerShown: false }} />
      <Stack.Screen name="RoasterDetail" component={RoasterDetailScreen} options={{ title: "Roaster", headerShown: false }} />
      <Stack.Screen name="RoasterForm" component={RoasterFormScreen} options={{ title: "Roaster", headerShown: false }} />
      <Stack.Screen name="BrewDetail" component={BrewDetailScreen} options={{ title: "Brew", headerShown: false }} />
      <Stack.Screen name="BrewForm" component={BrewFormScreen} options={{ title: "Brew", headerShown: false }} />
      <Stack.Screen name="Recipe" component={RecipeScreen} options={{ title: "Recipe", headerShown: false }} />
      <Stack.Screen name="RecipeEdit" component={RecipeEditScreen} options={{ title: "Recipe", headerShown: false }} />
      <Stack.Screen
        name="AdvisorResult"
        component={AdvisorResultScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "none",
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </Stack.Navigator>
  );
}
