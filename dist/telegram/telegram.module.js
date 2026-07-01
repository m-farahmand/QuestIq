"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramModule = void 0;
const common_1 = require("@nestjs/common");
const telegram_publisher_service_1 = require("./telegram-publisher.service");
const telegram_bot_service_1 = require("./telegram-bot.service");
const telegram_controller_1 = require("./telegram.controller");
const formatter_module_1 = require("../formatter/formatter.module");
const ranking_module_1 = require("../ranking/ranking.module");
const stackexchange_module_1 = require("../stackexchange/stackexchange.module");
let TelegramModule = class TelegramModule {
};
exports.TelegramModule = TelegramModule;
exports.TelegramModule = TelegramModule = __decorate([
    (0, common_1.Module)({
        imports: [formatter_module_1.FormatterModule, ranking_module_1.RankingModule, stackexchange_module_1.StackExchangeModule],
        controllers: [telegram_controller_1.TelegramController],
        providers: [telegram_publisher_service_1.TelegramPublisherService, telegram_bot_service_1.TelegramBotService],
        exports: [telegram_publisher_service_1.TelegramPublisherService],
    })
], TelegramModule);
//# sourceMappingURL=telegram.module.js.map