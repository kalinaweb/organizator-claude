'use client';

import { List, ListItem, ListItemButton, ListItemText, IconButton, Box, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, useTheme, useMediaQuery } from '@mui/material';
import { Delete, Edit, Add } from '@mui/icons-material';
import { useState } from 'react';
import type { Page, CreatePageDto, UpdatePageDto } from '@todo-app/shared';

interface PagesListProps {
  pages: Page[];
  selectedPageId: string | null;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (dto: CreatePageDto) => void;
  onUpdatePage: (pageId: string, dto: UpdatePageDto) => void;
  onDeletePage: (pageId: string) => void;
}

export const PagesList = ({
  pages,
  selectedPageId,
  onSelectPage,
  onCreatePage,
  onUpdatePage,
  onDeletePage,
}: PagesListProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [deletingPage, setDeletingPage] = useState<Page | null>(null);
  const [newTitle, setNewTitle] = useState('');

  const handleCreate = () => {
    if (newTitle.trim()) {
      onCreatePage({ title: newTitle.trim() });
      setNewTitle('');
      setCreateDialogOpen(false);
    }
  };

  const handleEdit = () => {
    if (editingPage && newTitle.trim()) {
      onUpdatePage(editingPage.id, { title: newTitle.trim() });
      setNewTitle('');
      setEditDialogOpen(false);
      setEditingPage(null);
    }
  };

  const openEditDialog = (page: Page) => {
    setEditingPage(page);
    setNewTitle(page.title);
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (page: Page) => {
    setDeletingPage(page);
    setDeleteDialogOpen(true);
  };

  const handleDelete = () => {
    if (deletingPage) {
      onDeletePage(deletingPage.id);
      setDeleteDialogOpen(false);
      setDeletingPage(null);
    }
  };

  return (
    <>
      <Box sx={{ p: isMobile ? 1.5 : 2.5 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
          sx={{
            py: isMobile ? 1 : 1.25,
            fontWeight: 600,
            fontSize: isMobile ? '0.875rem' : '0.9375rem',
            background: (t) => `linear-gradient(135deg, ${t.palette.primary.light} 0%, ${t.palette.primary.main} 100%)`,
            color: 'primary.contrastText',
          }}
        >
          Новая страница
        </Button>
      </Box>

      <List sx={{ px: isMobile ? 1 : 1.5 }}>
        {pages.map((page) => (
          <ListItem
            key={page.id}
            disablePadding
            secondaryAction={
              <Box>
                <IconButton size="small" onClick={() => openEditDialog(page)} sx={{ color: 'text.secondary' }}>
                  <Edit fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => openDeleteDialog(page)} sx={{ color: 'text.secondary' }}>
                  <Delete fontSize="small" />
                </IconButton>
              </Box>
            }
            sx={{ mb: 0.5 }}
          >
            <ListItemButton
              selected={selectedPageId === page.id}
              onClick={() => onSelectPage(page.id)}
              sx={{
                borderRadius: 2,
                '&.Mui-selected': {
                  bgcolor: (theme) => `${theme.palette.primary.main}15`,
                  '&:hover': {
                    bgcolor: (theme) => `${theme.palette.primary.main}20`,
                  },
                },
              }}
            >
              <ListItemText
                sx={{paddingRight: '25px',}}
                primary={page.title}
                primaryTypographyProps={{
                  fontWeight: selectedPageId === page.id ? 600 : 500,
                  fontSize: isMobile ? '0.875rem' : '0.9375rem',
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)}
        PaperProps={{
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
          },
        }}
      >
        <DialogTitle>Создать страницу</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Название страницы"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
              if (e.key === 'Escape') setCreateDialogOpen(false);
            }}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleCreate} variant="contained">Создать</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)}
        PaperProps={{
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
          },
        }}
      >
        <DialogTitle>Редактировать страницу</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Название страницы"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEdit();
              if (e.key === 'Escape') setEditDialogOpen(false);
            }}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleEdit} variant="contained">Сохранить</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
          },
        }}
      >
        <DialogTitle>Удалить страницу?</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите удалить страницу "{deletingPage?.title}"?
            Все списки и задачи на этой странице также будут удалены.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleDelete} variant="contained" color="error">Удалить</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
