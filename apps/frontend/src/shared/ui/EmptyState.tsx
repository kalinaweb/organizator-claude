import { Box, Typography, Button, useTheme, useMediaQuery } from '@mui/material';
import { Add } from '@mui/icons-material';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState = ({ title, description, actionLabel, onAction, icon }: EmptyStateProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: isMobile ? 200 : 300,
        p: isMobile ? 2 : 4,
        textAlign: 'center',
      }}
    >
      {icon && <Box sx={{ mb: isMobile ? 1.5 : 2, opacity: 0.5, transform: isMobile ? 'scale(0.7)' : 'scale(1)' }}>{icon}</Box>}
      <Typography variant="h6" gutterBottom sx={{ fontSize: isMobile ? '1.125rem' : '1.25rem' }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: isMobile ? '0.875rem' : '1rem' }}>
        {description}
      </Typography>
      {actionLabel && onAction && (
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={onAction}
          sx={{ mt: 2 }}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  );
};
