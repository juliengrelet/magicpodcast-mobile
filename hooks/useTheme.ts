import { themeService } from '@/API/themeService';
import { useQuery } from '@tanstack/react-query';

export const useThemes = () => {
  const { data: themes, isLoading: isLoadingThemes, error, refetch } = useQuery({
    queryKey: ['themes'],
    queryFn: themeService.findAll,
    retry: false,
    enabled: true,
    staleTime: 0
  });

  return {
    themes,
    isLoadingThemes,
    refetch
  };
};
