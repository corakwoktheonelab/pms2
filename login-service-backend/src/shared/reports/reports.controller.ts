import { Controller, Get, Param, Res } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { Response } from 'express';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('test-suite/:id')
  async generate(@Param('id') testSuiteId: string, @Res() res: Response) {
    const pdf = await this.reportsService.generateTestSuitePdf(testSuiteId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${testSuiteId}.pdf"`,
      'Content-Length': pdf.length,
    });

    res.end(pdf);
  }
}
