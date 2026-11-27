
from io import BytesIO
from xml.sax.saxutils import escape
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    LongTable,
    Image,
)
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.charts.piecharts import Pie


def generate_batch_pdf(batch):

    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        alignment=TA_CENTER,
        fontSize=21,
        textColor=colors.HexColor("#17365D"),
        spaceAfter=8
    )

    subtitle_style = ParagraphStyle(
        "Subtitle",
        parent=styles["Normal"],
        alignment=TA_CENTER,
        fontSize=9,
        textColor=colors.grey,
        spaceAfter=18
    )

    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        textColor=colors.HexColor("#17365D"),
        spaceBefore=12,
        spaceAfter=8
    )

    cell_style = ParagraphStyle(
        "CellStyle",
        parent=styles["BodyText"],
        fontSize=7,
        leading=9,
        wordWrap="CJK"
    )

    story = []

    story.append(Paragraph(
        "SMART SENTIMENT ANALYTICS",
        title_style
    ))

    story.append(Paragraph(
        "Batch Sentiment Analysis Report",
        subtitle_style
    ))

    created_at = batch.get("created_at")

    if created_at:
        report_date = created_at.strftime("%d %B %Y, %I:%M %p")
    else:
        report_date = datetime.now().strftime("%d %B %Y, %I:%M %p")

    story.append(Paragraph(
        f"<b>Source file:</b> {escape(str(batch.get('filename', 'Unknown')))}",
        styles["Normal"]
    ))

    story.append(Paragraph(
        f"<b>Report generated:</b> {report_date}",
        styles["Normal"]
    ))

    story.append(Spacer(1, 12))

    story.append(Paragraph(
        "1. Analysis Summary",
        heading_style
    ))

    total = batch.get("analyzed_count", 0)
    positive = batch.get("positive", 0)
    negative = batch.get("negative", 0)
    neutral = batch.get("neutral", 0)

    summary_data = [
        ["Total Analysed", "Positive", "Negative", "Neutral"],
        [str(total), str(positive), str(negative), str(neutral)]
    ]

    summary_table = Table(
        summary_data,
        colWidths=[40 * mm] * 4
    )

    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#EAF0F8")),
        ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#17365D")),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.white)
    ]))

    story.append(summary_table)
    story.append(Spacer(1, 15))

    story.append(Paragraph(
        "2. Sentiment Distribution",
        heading_style
    ))

    if total > 0:
        drawing = Drawing(420, 190)

        pie = Pie()
        pie.x = 105
        pie.y = 10
        pie.width = 180
        pie.height = 160

        pie.data = [positive, negative, neutral]
        pie.labels = [
            f"Positive ({positive})",
            f"Negative ({negative})",
            f"Neutral ({neutral})"
        ]

        pie.slices[0].fillColor = colors.HexColor("#27AE60")
        pie.slices[1].fillColor = colors.HexColor("#E74C3C")
        pie.slices[2].fillColor = colors.HexColor("#95A5A6")

        drawing.add(pie)
        story.append(drawing)

    story.append(Spacer(1, 10))

    story.append(Paragraph(
        "3. Detailed Sentiment Results",
        heading_style
    ))

    table_data = [[
        "Row",
        "Text",
        "Sentiment",
        "Positive",
        "Negative",
        "Neutral",
        "Compound"
    ]]

    for item in batch.get("results", []):
        scores = item.get("scores", {})

        text_value = escape(str(item.get("text", "")))

        table_data.append([
            str(item.get("row", "")),
            Paragraph(text_value, cell_style),
            str(item.get("sentiment", "")),
            str(scores.get("positive", 0)),
            str(scores.get("negative", 0)),
            str(scores.get("neutral", 0)),
            str(scores.get("compound", 0))
        ])

    results_table = LongTable(
        table_data,
        colWidths=[
            10 * mm,
            65 * mm,
            22 * mm,
            20 * mm,
            20 * mm,
            20 * mm,
            22 * mm
        ],
        repeatRows=1
    )

    results_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 7),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5DDE5")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            colors.HexColor("#F2F5F9")
        ]),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6)
    ]))

    story.append(results_table)

    def add_page_number(canvas, document):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.grey)
        canvas.drawString(
            18 * mm,
            10 * mm,
            "SmartSentiment Analytics | Confidential Report"
        )
        canvas.drawRightString(
            A4[0] - 18 * mm,
            10 * mm,
            f"Page {document.page}"
        )
        canvas.restoreState()

    doc.build(
        story,
        onFirstPage=add_page_number,
        onLaterPages=add_page_number
    )

    buffer.seek(0)

    return buffer
