import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
    async onModuleInit() {
        await this.$connect();

        // Ensure standard admin user exists
        const adminUser = await this.user.findUnique({ where: { username: 'admin' } });
        if (!adminUser) {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('300822', 10);
            await this.user.create({
                data: {
                    username: 'admin',
                    password: hashedPassword,
                }
            });
            console.log('Seeded default admin user: admin / 300822');
        }
    }
}
