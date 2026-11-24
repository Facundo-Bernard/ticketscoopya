import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import columnService from '../SERVICES/columnService';
import { TICKET_COLUMNS, type ColumnOption } from '../TYPES';

export interface ColumnsState {
  items: ColumnOption[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ColumnsState = {
  items: TICKET_COLUMNS,
  status: 'idle',
  error: null,
};

export const fetchColumns = createAsyncThunk<ColumnOption[], void, { rejectValue: string }>(
  'columns/fetchColumns',
  async (_, { rejectWithValue }) => {
    try {
      return await columnService.listColumns();
    } catch {
      return rejectWithValue('No se pudieron cargar las columnas del tablero.');
    }
  },
);

const columnsSlice = createSlice({
  name: 'columns',
  initialState,
  reducers: {
    setColumnsList: (state, action: PayloadAction<ColumnOption[]>) => {
      if (Array.isArray(action.payload) && action.payload.length > 0) {
        state.items = action.payload;
        state.status = 'succeeded';
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchColumns.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchColumns.fulfilled, (state, action) => {
        if (action.payload.length > 0) {
          state.items = action.payload;
        }
        state.status = 'succeeded';
      })
      .addCase(fetchColumns.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Error cargando columnas.';
      });
  },
});

export const { setColumnsList } = columnsSlice.actions;
export default columnsSlice.reducer;
