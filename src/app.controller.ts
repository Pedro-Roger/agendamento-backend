import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller('api')
export class AppController {
  constructor(private readonly prisma: PrismaService) { }

  // ─── Services ──────────────────────────────────────
  @Get('services')
  async getServices() {
    return this.prisma.service.findMany();
  }

  @Post('services')
  async createService(@Body() dto: any) {
    return this.prisma.service.create({ data: dto });
  }

  @Delete('services/:id')
  async deleteService(@Param('id') id: string) {
    return this.prisma.service.delete({ where: { id } });
  }

  // ─── Appointments ──────────────────────────────────
  @Get('appointments')
  async getAppointments() {
    return this.prisma.appointment.findMany({
      orderBy: [
        { appointmentDate: 'asc' },
        { appointmentTime: 'asc' },
      ],
    });
  }

  @Get('appointments/:id')
  async getAppointment(@Param('id') id: string) {
    return this.prisma.appointment.findUnique({ where: { id } });
  }

  @Get('appointments/available-times')
  async getAvailableTimes(@Query('date') date: string) {
    const allSlots = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
    const booked = await this.prisma.appointment.findMany({
      where: { appointmentDate: date }
    });
    const bookedTimes = booked.map(app => app.appointmentTime);
    return allSlots.filter(t => !bookedTimes.includes(t));
  }

  @Post('appointments')
  async createAppointment(@Body() dto: any) {
    const saved = await this.prisma.appointment.create({ data: dto });

    // ── Google Calendar Placeholder ──
    // When integrated, create event here and store googleEventId + meetLink
    console.log(`[Google Calendar Sync]: Event added for ${dto.appointmentDate} at ${dto.appointmentTime}`);

    return saved;
  }

  @Patch('appointments/:id')
  async updateAppointment(@Param('id') id: string, @Body() dto: any) {
    return this.prisma.appointment.update({
      where: { id },
      data: dto,
    });
  }

  @Patch('appointments/:id/notes')
  async updateSessionNotes(@Param('id') id: string, @Body() body: { sessionNotes: string }) {
    return this.prisma.appointment.update({
      where: { id },
      data: { sessionNotes: body.sessionNotes },
    });
  }

  @Patch('appointments/:id/status')
  async updateAppointmentStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.prisma.appointment.update({
      where: { id },
      data: { status: body.status },
    });
  }

  @Delete('appointments/:id')
  async deleteAppointment(@Param('id') id: string) {
    return this.prisma.appointment.delete({ where: { id } });
  }

  // ─── Google Calendar (placeholder) ─────────────────
  @Post('calendar/sync/:id')
  async syncToGoogleCalendar(@Param('id') id: string) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appointment) return { error: 'Appointment not found' };

    // ── TODO: Replace with actual Google Calendar API call ──
    // const calendar = google.calendar({ version: 'v3', auth: oAuth2Client });
    // const event = await calendar.events.insert({ calendarId: 'primary', resource: { ... } });
    // const googleEventId = event.data.id;
    // const meetLink = event.data.hangoutLink;

    const mockGoogleEventId = `gcal_${Date.now()}`;
    const mockMeetLink = `https://meet.google.com/mock-${id.slice(0, 8)}`;

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        googleEventId: mockGoogleEventId,
        meetLink: mockMeetLink,
      },
    });

    console.log(`[Google Calendar]: Synced appointment ${id} → Event ${mockGoogleEventId}`);
    return updated;
  }

  @Delete('calendar/sync/:id')
  async removeFromGoogleCalendar(@Param('id') id: string) {
    // ── TODO: Remove event from Google Calendar ──
    // await calendar.events.delete({ calendarId: 'primary', eventId: googleEventId });

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { googleEventId: null, meetLink: null },
    });

    console.log(`[Google Calendar]: Removed sync for appointment ${id}`);
    return updated;
  }

  // ─── Auth ──────────────────────────────────────────
  @Post('login')
  async login(@Body() body: any) {
    const { username, password } = body;
    const user = await this.prisma.user.findUnique({ where: { username } });

    if (!user) {
      return { success: false, message: 'Usuário não encontrado' };
    }

    const bcrypt = require('bcryptjs');
    const isValid = await bcrypt.compare(password, user.password);

    if (isValid) {
      return { success: true, token: 'admin-magic-token' };
    }

    return { success: false, message: 'Senha incorreta' };
  }
}
