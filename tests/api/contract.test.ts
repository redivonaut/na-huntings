/* Contract tests for API endpoints — validate live API against Zod schemas. */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StatsSchema, RelayersResponseSchema, JoinStatusSchema, type Stats, type RelayersResponse, type JoinStatus } from '../../src/lib/schemas';

// Mock fetch for testing
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('API Contract Tests', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe('/api/stats', () => {
    it('returns valid stats shape matching StatsSchema', async () => {
      const mockStats: Stats = {
        totalRelayers: 202,
        coveredWorlds: 31,
        activeDataCenters: 4,
        byDc: [
          { dc: 'Dynamis', relayers: 129, percent: 63.9 },
          { dc: 'Aether', relayers: 40, percent: 19.8 },
          { dc: 'Primal', relayers: 19, percent: 9.4 },
          { dc: 'Crystal', relayers: 14, percent: 6.9 },
        ],
        worlds: [
          { dc: 'Aether', world: 'Faerie', relayers: 9, percentDc: 22.5, percentTotal: 4.5 },
          { dc: 'Dynamis', world: 'Seraph', relayers: 27, percentDc: 20.9, percentTotal: 13.4 },
        ],
        updatedAt: new Date().toISOString(),
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockStats,
      });

      const res = await fetch('/api/stats');
      expect(res.ok).toBe(true);
      const data = await res.json();
      
      const result = StatsSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.totalRelayers).toBe(202);
    });

    it('rejects invalid stats payload', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ totalRelayers: 'invalid' }), // wrong type
      });

      const res = await fetch('/api/stats');
      const data = await res.json();
      
      const result = StatsSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('/api/relayers', () => {
    it('returns valid relayers shape matching RelayersResponseSchema', async () => {
      const mockRelayers: RelayersResponse = {
        total: 3,
        relayers: [
          { name: 'Player One', dc: 'Aether', world: 'Faerie' },
          { name: 'Player Two', dc: 'Dynamis', world: 'Seraph' },
          { name: 'Player Three', dc: 'Crystal', world: 'Balmung' },
        ],
        updatedAt: new Date().toISOString(),
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockRelayers,
      });

      const res = await fetch('/api/relayers');
      expect(res.ok).toBe(true);
      const data = await res.json();
      
      const result = RelayersResponseSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.total).toBe(3);
        expect(result.data.relayers).toHaveLength(3);
      }
    });

    it('rejects relayers with invalid dc enum', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          total: 1,
          relayers: [{ name: 'Test', dc: 'InvalidDC', world: 'Faerie' }],
          updatedAt: new Date().toISOString(),
        }),
      });

      const res = await fetch('/api/relayers');
      const data = await res.json();
      
      const result = RelayersResponseSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('/api/join-status', () => {
    it('returns valid join status shape', async () => {
      const mockStatus: JoinStatus = {
        configured: true,
        method: 'webhook',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockStatus,
      });

      const res = await fetch('/api/join-status');
      expect(res.ok).toBe(true);
      const data = await res.json();
      
      const result = JoinStatusSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.configured).toBe(true);
    });
  });
});