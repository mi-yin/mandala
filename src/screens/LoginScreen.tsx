import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { NotoSerifSC_700Bold, useFonts } from '@expo-google-fonts/noto-serif-sc';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  ImageBackground,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { createLoginStyles } from '../styles/loginStyles';
import { useResponsiveLayout } from '../styles/responsive';


type LoginScreenProps = {
  onGuestMode: () => void;
};


type LoginNotice = {
  tone: 'info' | 'warning';
  text: string;
} | null;


export function LoginScreen({
  onGuestMode,
}: LoginScreenProps) {
  const layout = useResponsiveLayout();
  const styles = useMemo(
    () => createLoginStyles(layout),
    [layout],
  );

  const [fontsLoaded] =
    useFonts({
      NotoSerifSC_700Bold,
    });

  const [
    account,
    setAccount,
  ] = useState('');

  const [
    password,
    setPassword,
  ] = useState('');

  const [
    passwordVisible,
    setPasswordVisible,
  ] = useState(false);

  const [
    rememberMe,
    setRememberMe,
  ] = useState(true);

  const [
    notice,
    setNotice,
  ] = useState<LoginNotice>(
    null,
  );


  if (!fontsLoaded) {
    return null;
  }


  const showUnavailableNotice =
    (feature: string) => {
      setNotice({
        tone: 'info',

        text:
          `${feature}需要接入真实账号服务后才能使用。当前版本不会模拟登录结果。`,
      });
    };


  const handleLogin = () => {
    const normalizedAccount =
      account.trim();

    if (!normalizedAccount) {
      setNotice({
        tone: 'warning',
        text:
          '请输入手机号或邮箱。',
      });

      return;
    }

    if (!password) {
      setNotice({
        tone: 'warning',
        text:
          '请输入密码。',
      });

      return;
    }

    /*
     * 当前项目没有账号服务器，
     * 所以绝不能在这里伪造
     * “登录成功”。
     */
    setNotice({
      tone: 'info',

      text:
        '当前版本尚未接入账号服务器，因此无法验证账号和密码。请先使用游客模式体验；接入真实后端后，这里再执行正式登录。',
    });
  };


  return (
    <ScreenContainer
      horizontalPadding={false}
      backgroundColor="#F4F7F8"
    >
      <StatusBar
        style="dark"
      />

      <ImageBackground
        source={require(
          '../../assets/login/bck.png'
        )}
        resizeMode="cover"
        style={styles.bg}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={
            styles.content
          }
          showsVerticalScrollIndicator={
            false
          }
          keyboardShouldPersistTaps="handled"
        >
          <Text
            style={[
              styles.welcome,
              styles.brandFont,
            ]}
          >
            欢迎来到
          </Text>

          <Text
            style={[
              styles.brand,
              styles.brandFont,
            ]}
          >
            曼心花境
          </Text>

          <Text
            style={[
              styles.slogan,
              styles.brandFont,
            ]}
          >
            遇见更好的自己
          </Text>


          {/* 账号 */}
          <View
            style={styles.input}
          >
            <Feather
              name="smartphone"
              size={22}
              color="#78909C"
            />

            <TextInput
              value={account}
              onChangeText={(value) => {
                setAccount(value);
                setNotice(null);
              }}
              placeholder="请输入手机号/邮箱"
              placeholderTextColor="#90A4AE"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              accessibilityLabel="手机号或邮箱"
              style={[
                styles.inputText,
                {
                  flex: 1,
                  paddingVertical: 0,
                },
              ]}
            />
          </View>


          {/* 密码 */}
          <View
            style={styles.input}
          >
            <Ionicons
              name="lock-closed-outline"
              size={22}
              color="#78909C"
            />

            <TextInput
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setNotice(null);
              }}
              placeholder="请输入密码"
              placeholderTextColor="#90A4AE"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={
                !passwordVisible
              }
              returnKeyType="done"
              onSubmitEditing={
                handleLogin
              }
              accessibilityLabel="密码"
              style={[
                styles.inputText,
                {
                  flex: 1,
                  paddingVertical: 0,
                },
              ]}
            />

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                setPasswordVisible(
                  (current) =>
                    !current,
                )
              }
              accessibilityLabel={
                passwordVisible
                  ? '隐藏密码'
                  : '显示密码'
              }
              style={{
                width: 44,
                height: 44,
                alignItems:
                  'center',
                justifyContent:
                  'center',
              }}
            >
              <Ionicons
                name={
                  passwordVisible
                    ? 'eye-off-outline'
                    : 'eye-outline'
                }
                size={24}
                color="#78909C"
              />
            </TouchableOpacity>
          </View>


          {/* 记住我 / 忘记密码 */}
          <View
            style={styles.row}
          >
            <TouchableOpacity
              style={
                styles.remember
              }
              activeOpacity={0.75}
              onPress={() =>
                setRememberMe(
                  (current) =>
                    !current,
                )
              }
              accessibilityLabel={
                rememberMe
                  ? '取消记住我'
                  : '开启记住我'
              }
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    backgroundColor:
                      rememberMe
                        ? '#18B7AA'
                        : '#FFFFFF',

                    borderWidth:
                      rememberMe
                        ? 0
                        : 1,

                    borderColor:
                      '#B7C9CE',
                  },
                ]}
              >
                {rememberMe ? (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color="#FAFBFB"
                  />
                ) : null}
              </View>

              <Text
                style={
                  styles.rememberText
                }
              >
                记住我
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                showUnavailableNotice(
                  '忘记密码'
                )
              }
            >
              <Text
                style={styles.forgot}
              >
                忘记密码？
              </Text>
            </TouchableOpacity>
          </View>


          {/* 页面内提示 */}
          {notice ? (
            <View
              style={{
                width: '100%',

                borderRadius: 14,

                paddingHorizontal:
                  15,

                paddingVertical:
                  12,

                marginBottom:
                  14,

                backgroundColor:
                  notice.tone ===
                  'warning'
                    ? '#FFF7E8'
                    : '#EAF9F7',

                borderWidth: 1,

                borderColor:
                  notice.tone ===
                  'warning'
                    ? '#F2D7A3'
                    : '#D4EFEC',

                flexDirection:
                  'row',

                alignItems:
                  'flex-start',

                gap: 9,
              }}
            >
              <Ionicons
                name={
                  notice.tone ===
                  'warning'
                    ? 'alert-circle-outline'
                    : 'information-circle-outline'
                }
                size={20}
                color={
                  notice.tone ===
                  'warning'
                    ? '#C98416'
                    : '#168D84'
                }
              />

              <Text
                style={{
                  flex: 1,

                  color:
                    '#54656D',

                  fontSize: 14,

                  lineHeight: 21,
                }}
              >
                {notice.text}
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  setNotice(null)
                }
                accessibilityLabel="关闭提示"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="#78909C"
                />
              </TouchableOpacity>
            </View>
          ) : null}


          {/* 登录 */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={
              styles.primaryBtn
            }
            onPress={
              handleLogin
            }
          >
            <Text
              style={
                styles.primaryText
              }
            >
              登录
            </Text>
          </TouchableOpacity>


          {/* 游客 */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={
              styles.ghostBtn
            }
            onPress={() => {
              setNotice(null);
              onGuestMode();
            }}
          >
            <Text
              style={
                styles.ghostText
              }
            >
              游客模式
            </Text>
          </TouchableOpacity>


          <View
            style={
              styles.dividerRow
            }
          >
            <View
              style={styles.line}
            />

            <Text
              style={
                styles.dividerText
              }
            >
              其他登录方式
            </Text>

            <View
              style={styles.line}
            />
          </View>


          {/* 其他登录方式 */}
          <View
            style={styles.socialRow}
          >
            <TouchableOpacity
              style={
                styles.socialBtn
              }
              activeOpacity={0.75}
              onPress={() =>
                showUnavailableNotice(
                  '手机号快捷登录'
                )
              }
            >
              <Feather
                name="phone"
                size={24}
                color="#39C27F"
              />
            </TouchableOpacity>


            <TouchableOpacity
              style={
                styles.socialBtn
              }
              activeOpacity={0.75}
              onPress={() =>
                showUnavailableNotice(
                  'Apple 登录'
                )
              }
            >
              <Ionicons
                name="logo-apple"
                size={26}
                color="#263238"
              />
            </TouchableOpacity>


            <TouchableOpacity
              style={
                styles.socialBtn
              }
              activeOpacity={0.75}
              onPress={() =>
                showUnavailableNotice(
                  '微信登录'
                )
              }
            >
              <MaterialCommunityIcons
                name="wechat"
                size={26}
                color="#39C27F"
              />
            </TouchableOpacity>
          </View>


          <Text
            style={styles.agreement}
          >
            登录即表示同意{' '}

            <Text
              style={styles.link}
            >
              《用户协议》
            </Text>

            {' '}和{' '}

            <Text
              style={styles.link}
            >
              《隐私政策》
            </Text>
          </Text>
        </ScrollView>
      </ImageBackground>
    </ScreenContainer>
  );
}
