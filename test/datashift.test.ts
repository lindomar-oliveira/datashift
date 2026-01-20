import { defineShape } from '~/index';

describe('Datashift', () => {
  describe('basic field rules', () => {
    it('should include fields defined as true', async () => {
      const input = { name: 'John Doe' };
      const shape = defineShape<typeof input>()({
        name: true
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ name: 'John Doe' });
    });

    it('should exclude fields defined as false', async () => {
      const input = { name: 'John Doe', password: 'secret' };
      const shape = defineShape<typeof input>()(
        {
          password: false
        },
        { passthrough: true }
      );

      const output = await shape.shift(input);
      expect(output).toEqual({ name: 'John Doe' });
    });
  });

  describe('path resolution', () => {
    it('should map fields using dot notation', async () => {
      const input = { username: 'John', contact: { email: 'john@example.com' } };
      const shape = defineShape<typeof input>()({
        name: 'username',
        email: 'contact.email'
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ name: 'John', email: 'john@example.com' });
    });

    it('should map fields using deeply nested paths', async () => {
      const input = {
        a: {
          b: {
            c: {
              d: {
                value: 'deep'
              }
            }
          }
        }
      };
      const shape = defineShape<typeof input>()({
        deepValue: 'a.b.c.d.value'
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ deepValue: 'deep' });
    });

    it('should map fields using wildcard [*]', async () => {
      const input = {
        users: [{ name: 'John Doe' }, { name: 'Jane Doe' }]
      };
      const shape = defineShape<typeof input>()({
        names: 'users[*].name'
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ names: ['John Doe', 'Jane Doe'] });
    });

    it('should map fields using array indexes', async () => {
      const input = {
        items: ['first', 'second', 'third']
      };
      const shape = defineShape<typeof input>()({
        firstItem: 'items[0]',
        thirdItem: 'items[2]'
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ firstItem: 'first', thirdItem: 'third' });
    });
  });

  describe('transform', () => {
    it('should apply transform function', async () => {
      const input = { userId: 1 };
      const shape = defineShape<typeof input>()({
        name: {
          from: 'userId',
          transform: async (v: number) => {
            await new Promise((resolve) => setTimeout(resolve, 10));
            return `User ${v}`;
          }
        }
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ name: 'User 1' });
    });

    it('should pass context to transform function', async () => {
      const input = { firstName: 'John', lastName: 'Doe' };
      const shape = defineShape<typeof input>()({
        fullName: {
          transform: (_, ctx) => `${ctx.firstName} ${ctx.lastName}`
        }
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ fullName: 'John Doe' });
    });

    it('should apply default value instead of null/undefined values', async () => {
      const input = {};
      const shape = defineShape<typeof input>()({
        name: {
          defaultValue: 'Unknown'
        }
      });

      const output = await shape.shift(input);
      expect(output).toEqual({ name: 'Unknown' });
    });

    it('should throw descriptive error if transform function fails', async () => {
      const input = {};
      const shape = defineShape<typeof input>()({
        broken: {
          transform: () => {
            throw new Error('Boom');
          }
        }
      });

      await expect(shape.shift(input)).rejects.toThrow(
        'Error in transform for key="broken", path="broken": Boom'
      );
    });
  });
});
