'use client';

import { Box, Button, InputBase, Typography, ButtonGroup, useTheme, useMediaQuery } from '@mui/material';
import { useState, useCallback, useRef } from 'react';
import { ListCard } from './ListCard';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useLists } from '../model/useLists';
import { useThemeMode } from '@/app/providers';

interface ListsWorkspaceProps {
  pageId: string;
  pageTitle: string;
}

export const ListsWorkspace = ({ pageId, pageTitle }: ListsWorkspaceProps) => {
  const { themeMode } = useThemeMode();
  const theme = useTheme();
  const isMobileMD = useMediaQuery(theme.breakpoints.down('md'));
  const isMobileSM = useMediaQuery(theme.breakpoints.down('sm'));
  const { lists, createList, updateList, deleteList, refetch } = useLists(pageId);
  const [newListTitle, setNewListTitle] = useState('');
  const taskRefetchMapRef = useRef<Map<string, () => Promise<void>>>(new Map());

  const registerTaskRefetch = useCallback((listId: string, refetchFn: () => Promise<void>) => {
    taskRefetchMapRef.current.set(listId, refetchFn as () => Promise<void>);
  }, []);

  const refetchSourceList = useCallback(async (listId: string) => {
    const refetchFn = taskRefetchMapRef.current.get(listId);
    if (refetchFn) {
      await refetchFn();
    }
  }, []);

  const handleCreateList = async () => {
    if (newListTitle.trim()) {
      await createList({ title: newListTitle.trim(), pageId });
      setNewListTitle('');
    }
  };

  return (
    <Box sx={{ 
      p: isMobileMD ? 2 : 4, 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', 
      background: `url(/background-lists-${themeMode}.svg)`, 
      backgroundRepeat: 'no-repeat', 
      backgroundSize: 'cover', 
      backgroundPositionY: '250px',
    }}>
      <Box sx={{ mb: isMobileSM ? 2 : 4, display: 'flex', justifyContent: 'space-between', flexDirection: isMobileSM ? 'column' : 'row', gap: isMobileSM ? 1.5 : 0}}>
        <Typography variant="h4" sx={{ 
          fontWeight: 700, 
          color: 'text.primary', 
          mb: isMobileMD ? 1 : 2,
          fontSize: isMobileMD ? '1.5rem' : '2rem',
        }}>
          {pageTitle}
        </Typography>
        <Box sx={{ maxWidth: isMobileSM ? '100%' : 300, width: '100%' }}>
          <ButtonGroup sx={{ width: '100%', alignItems: 'center', height: '39px' }} variant="contained" aria-label="Add list">
            <InputBase
              size="small"
              placeholder="Добавить список"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateList();
              }}
              autoFocus
              fullWidth
            />
            <Box>
              <Button size="small" onClick={handleCreateList} variant="contained" sx={{ fontWeight: 600 }}>
                +
              </Button>
            </Box>
          </ButtonGroup>
        </Box>
      </Box>

      {lists.length === 0 ? (
        <EmptyState
          title="Нет списков"
          description="Создайте первый список для организации задач"
        />
      ) : (
        <Box
          sx={{
            display: 'flex',
            gap: isMobileMD ? 1.5 : 3,
            overflowX: 'auto',
            pb: isMobileMD ? 2 : 3,
            alignItems: 'flex-start',
            flexGrow: 1,            
            '&::-webkit-scrollbar': {
              height: 6,
            },
            '&::-webkit-scrollbar-track': {
              bgcolor: 'background.default',
              borderRadius: 4,
            },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'text.secondary',
              borderRadius: 4,
              '&:hover': {
                bgcolor: 'text.primary',
              },
            },
          }}
        >
          {lists.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              onUpdateList={updateList}
              onDeleteList={deleteList}
              onRefetch={refetch}
              onRefetchSourceList={refetchSourceList}
              onRegisterTaskRefetch={registerTaskRefetch}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};
