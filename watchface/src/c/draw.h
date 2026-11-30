#pragma once
void draw_bitmap(GContext *ctx, int imageresource, GRect iconrect, uint8_t iconColor, uint8_t bgColor);
void draw_rect(GContext *ctx,GColor fillcolor,GColor borderColor, uint8_t borders[4], GRect bound);
#ifdef PBL_ROUND
void draw_rect_round(GContext *ctx,GColor fillcolor,GColor borderColor, GPoint center, uint16_t radius);
#endif
uint8_t write_text2(GContext * ctx, const char *text, uint8_t small, const char *text2, uint8_t small2,GSize padding,GRect bound,GTextAlignment alignment,uint8_t color);
GSize get_text_size(const char *szoveg,uint8_t small,uint16_t width);
uint8_t get_text_height(uint8_t size);
void draw_icon_number(GContext *ctx, const char *text, GRect interior, uint8_t color);
void draw_date_number(GContext *ctx, uint8_t day, GRect icon, uint8_t color);
void draw_derror(GContext * ctx,uint8_t bgColor,uint8_t textColor,GPoint point);
