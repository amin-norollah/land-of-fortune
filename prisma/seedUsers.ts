import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api/v1.2';
const NUM_USERS = 100;

const createUser = async (email: string, password: string) => {
  try {
    const response = await axios.post(`${BASE_URL}/auth/manual/signup`, {
      email,
      password,
    });
    return response.data.data;
  } catch (error) {
    console.error('Error creating user:', error.response?.data || error.message);
    throw error;
  }
};

const createUserConfig = async (accessToken: string, config: any) => {
  try {
    const response = await axios.post(`${BASE_URL}/users/config`, config, {
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data.data;
  } catch (error) {
    console.error('Error creating user config:', error.response?.data || error.message);
    throw error;
  }
};

const refreshAccessToken = async (refreshToken: string) => {
  try {
    const response = await axios.post(`${BASE_URL}/auth/refresh`, {
      refreshToken,
    });
    return response.data.data.accessToken;
  } catch (error) {
    console.error('Error refreshing access token:', error.response?.data || error.message);
    throw error;
  }
};

const callAdditionalApis = async (accessToken: string) => {
  try {
    const headers = { Authorization: `Bearer ${accessToken}` };

    console.log('Calling /api/v1.2/resource...');
    const resourceResponse = await axios.get(`${BASE_URL}/resource`, { headers });
    // console.log('Resource Response:', resourceResponse.data.data);

    console.log('Calling /api/v1.2/resource/coin...');
    const coinResponse = await axios.get(`${BASE_URL}/resource/coin`, { headers });
    // console.log('Coin Response:', coinResponse.data.data);

    console.log('Calling /api/v1.2/villages...');
    const villagesResponse = await axios.get(`${BASE_URL}/villages`, { headers });
    // console.log('Villages Response:', villagesResponse.data.data);
  } catch (error) {
    console.error('Error calling additional APIs:', error.response?.data || error.message);
    throw error;
  }
};

const main = async () => {
  try {
    for (let i = 0; i < NUM_USERS; i++) {
      const email = `user${i}-${Math.random()}@example.com`;
      const password = `password${i}`;

      console.log(`Creating user ${email}...`);
      const auth = await createUser(email, password);

      console.log(`Creating config for ${email}...`);
      const config = {
        prefix: 'king',
        name: `User${i}`,
        image: `m-5`,
        lang: 'en',
      };
      await createUserConfig(auth.accessToken, config);

      console.log(`Refreshing access token for ${email}...`);
      const newAccessToken = await refreshAccessToken(auth.refreshToken);

      console.log(`Calling additional APIs for ${email}...`);
      await callAdditionalApis(newAccessToken);

      console.log(`User ${email} processed successfully with refreshed access token.`);
      console.log('\n*************************************************************\n');
    }
  } catch (error) {
    console.error('Error in processing:', error.message);
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
