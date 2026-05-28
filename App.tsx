// App.tsx

import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View, ActivityIndicator } from 'react-native';
// 导入 React-Redux 的核心组件 Provider，用于向整个应用树注入全局 Store 仓库
import { Provider } from 'react-redux';

// 导入配置好的唯一状态仓库 store，以及项目中封装的强类型 Hooks 和用户状态动作
import store, { useAppDispatch, useAppSelector, setUser } from './src/store';

// 导入 Firebase 官方身份验证模块提供的状态监听器方法
import { onAuthStateChanged } from 'firebase/auth';
// 导入配置完毕的全局身份验证 auth 实例
import { auth } from './src/services/firebaseConfig';
// 导入全局 UI 颜色表
import { colors } from './src/utils/colors';

// 导入统一的导航包裹容器组件
import { NavigationContainer } from '@react-navigation/native';
// 导入未登录状态下的身份验证层堆栈导航器组件
import AuthStackNavigator from './src/navigation/AuthStackNavigator';
// 导入已登录状态下的核心主功能层堆栈导航器组件
import { RootStackNavigator } from './src/navigation/RootStackNavigator'; 

// 声明内部根容器业务组件
function RootAppContent() {
  // 实例化强类型 Redux 分发总线指针
  const dispatch = useAppDispatch();
  
  // 通过强类型 Selector 实时读取全局状态树中用户是否已成功登录的布尔标识状态
  const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
  
  // 声明局部的布尔状态变量，用于标记应用是否正在执行初始化的凭证检查流程
  const [appInitializing, setAppInitializing] = useState<boolean>(true);

  // 挂载副作用钩子，用于在应用组件冷启动挂载时注册并订阅云端令牌状态
  useEffect(() => {
    // 调用 Firebase 原生监听 API，实时捕捉用户登录态的流转切换（包含本地缓存令牌的自动恢复）
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      // 分支判定：如果从手机底层或云端握手中捕获到了有效的登录用户凭证对象
      if (firebaseUser) {
        // 派发同步动作，将提取出的用户唯一 UID 和注册邮箱打入全局 Redux Store 内存库中
        dispatch(setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
        }));
      } else {
        // 如果返回的用户对象不存在（代表未登录或点击了退出登录），则向 Redux 派发 null 清空登录态
        dispatch(setUser(null));
      }
      
      // 首次令牌状态异步核对完毕，立刻将本地初始化加载状态设为 false，关闭加载视图
      setAppInitializing(false);
    });

    // 返回生命周期清除钩子：在组件被销毁卸载时自动解绑 Firebase 监听总线，杜绝内存泄漏隐患
    return unsubscribe;
  }, [dispatch]);

  // 安全防白屏断点拦截：如果当前应用还处于检查本地登录令牌的初始化过程中
  if (appInitializing) {
    return (
      // 渲染居中对齐的独立等待视图容器
      <View style={styles.initializingContainer}>
        {/* 悬挂大号的环形转圈菊花指示器，并绑定主色调番茄红 */}
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    // 使用导航容器包裹应用的所有路由视图层级
    <NavigationContainer>
      {/* 全局统一配置手机系统的状态栏（背景色设为主色红，状态栏上的时间电池图标采用白色 light-content） */}
      <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      
      {/* 核心条件分流：根据全局的 isAuthenticated 布尔变量，对路由层级实施绝对安全硬隔离 */}
      {isAuthenticated ? (
        // 如果认证布尔值为真，加载包含 Tab 面板及后续复杂业务的 RootStackNavigator 堆栈
        <RootStackNavigator /> 
      ) : (
        // 如果认证布尔值为假，强制将其收拢限制在包含登录和注册界面的 AuthStackNavigator 堆栈内
        <AuthStackNavigator />
      )}
    </NavigationContainer>
  );
}

// 默认导出最高起点应用入口组件
export default function App() {
  return (
    // 外层使用 react-redux 的 Provider 组件进行拦截包裹，并将唯一的全局仓库 store 作为属性注入
    <Provider store={store}>
      {/* 渲染内部包含路由状态及业务流转的根节点内容组件 */}
      <RootAppContent />
    </Provider>
  );
}

// 样式表声明区域
const styles = StyleSheet.create({
  // 初始化等待界面的卡片式大容器
  initializingContainer: {
    flex: 1, // 充满手机屏幕的全部物理宽高
    backgroundColor: colors.primaryLight ?? '#FFF5F5', // 选用项目专属的极浅浅粉红背景底色，若缺失则用硬编码十六进制兜底
    justifyContent: 'center', // 促使内部的 ActivityIndicator 菊花图在纵向主轴方向绝对居中
    alignItems: 'center',     // 促使内部的 ActivityIndicator 菊花图在横向水平方向绝对居中
  },
});