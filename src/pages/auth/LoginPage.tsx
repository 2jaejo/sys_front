import { useState, type FormEvent } from 'react';
import { Card, TextField, Button, Typography, Box, Alert, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import axiosInstance from '../../utils/Axios';
import firsonLogo from '../../assets/firson_logo.png';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

const LoginPage = ({ onLoginSuccess }: LoginPageProps) => {
  const [email, setEmail] = useState('firson');
  const [password, setPassword] = useState('firson');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const brandRed = '#d84a4a';
  const brandRedDeep = '#b93838';
  const brandGray = '#b7b1af';
  const brandInk = '#231f20';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    axiosInstance
      .post(
        `/auth/login`,
        JSON.stringify({
          email,
          password,
        }),
      )
      .then((res) => {

        localStorage.setItem('accessToken', res.data.token);
        localStorage.setItem('userNm', res.data.user.user_nm);
        localStorage.setItem('cp_cd', res.data.user.company_cd);

        onLoginSuccess();
      })
      .catch((error) => {
        setError('로그인에 실패했습니다.');
        console.error('Error fetching data:', error);
      })
      .finally(() => {
        setIsLoading(false);

      });

  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `
          radial-gradient(circle at top left, ${alpha(brandRed, 0.2)} 0%, transparent 34%),
          radial-gradient(circle at bottom right, ${alpha(brandGray, 0.35)} 0%, transparent 38%),
          linear-gradient(135deg, #f6f1ef 0%, #ece4df 52%, #ddd5d1 100%)
        `,
        px: 2,
        py: 4,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Card
        sx={{
          p: { xs: 3, sm: 4 },
          width: '100%',
          maxWidth: 470,
          minWidth: { xs: 'auto', sm: 400 },
          borderRadius: 6,
          border: `1px solid ${alpha('#ffffff', 0.75)}`,
          boxShadow: `0 28px 80px ${alpha(brandInk, 0.16)}`,
          background: `linear-gradient(180deg, ${alpha('#ffffff', 0.96)} 0%, ${alpha('#fffaf7', 0.93)} 100%)`,
          backdropFilter: 'blur(18px)',
          position: 'relative',
          overflow: 'hidden',
          zIndex: 1,
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(155deg, ${alpha('#ffffff', 0.64)} 0%, transparent 42%)`,
            pointerEvents: 'none',
          },
        }}
      >
        <Box sx={{ textAlign: 'center', mb: 3.5, position: 'relative', zIndex: 1 }}>
          <Box
            component="img"
            src={firsonLogo}
            alt="Firson 로고"
            sx={{
              display: 'block',
              width: '100%',
              maxWidth: { xs: 240, sm: 270 },
              height: 'auto',
              mx: 'auto',
              mb: 2,
            }}
          />
          <Typography
            variant="body2"
            sx={{
              color: alpha(brandInk, 0.72),
              fontSize: '0.98rem',
              letterSpacing: '0.04em',
            }}
          >
            Smart-a AI System
          </Typography>
          
        </Box>

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: 'grid',
            gap: 1,
            position: 'relative',
            zIndex: 1,
          }}
        >
          <TextField
            fullWidth
            label="사용자 ID"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
            autoFocus
            slotProps={{ htmlInput: { maxLength: 50 } }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                backgroundColor: alpha('#ffffff', 0.72),
                '& fieldset': {
                  borderColor: alpha(brandInk, 0.12),
                },
                '&:hover fieldset': {
                  borderColor: alpha(brandRed, 0.45),
                },
                '&.Mui-focused fieldset': {
                  borderColor: brandRed,
                },
              },
              '& .MuiInputLabel-root.Mui-focused': {
                color: brandRedDeep,
              },
            }}
          />
          <TextField
            fullWidth
            label="비밀번호"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            required
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
              htmlInput: {
                maxLength: 50
              }
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                backgroundColor: alpha('#ffffff', 0.72),
                '& fieldset': {
                  borderColor: alpha(brandInk, 0.12),
                },
                '&:hover fieldset': {
                  borderColor: alpha(brandRed, 0.45),
                },
                '&.Mui-focused fieldset': {
                  borderColor: brandRed,
                },
              },
              '& .MuiInputLabel-root.Mui-focused': {
                color: brandRedDeep,
              },
            }}
          />

          {error && (
            <Alert severity="error" sx={{ mt: 1.5, borderRadius: 3 }}>
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={isLoading}
            sx={{
              mt: 2.5,
              py: { xs: 1.2, sm: 1.5 },
              fontSize: { xs: '0.95rem', sm: '1rem' },
              fontWeight: 700,
              borderRadius: 999,
              letterSpacing: '0.04em',
              color: '#fffdfc',
              background: `linear-gradient(90deg, ${brandRed} 0%, ${brandRedDeep} 100%)`,
              boxShadow: `0 16px 30px ${alpha(brandRed, 0.3)}`,
              '&:hover': {
                background: `linear-gradient(90deg, ${brandRedDeep} 0%, #992f2f 100%)`,
                boxShadow: `0 18px 34px ${alpha(brandRedDeep, 0.32)}`,
              },
              '&.Mui-disabled': {
                color: alpha('#ffffff', 0.82),
                background: alpha(brandGray, 0.85),
              },
            }}
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </Button>
        </Box>
      </Card>
    </Box>
  );
};

export default LoginPage;
