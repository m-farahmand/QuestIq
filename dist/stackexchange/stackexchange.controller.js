"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StackExchangeController = void 0;
const common_1 = require("@nestjs/common");
const stackexchange_service_1 = require("./stackexchange.service");
const constants_1 = require("../common/constants");
let StackExchangeController = class StackExchangeController {
    stackExchange;
    constructor(stackExchange) {
        this.stackExchange = stackExchange;
    }
    async fetchQuestions() {
        const count = await this.stackExchange.fetchQuestions([
            ...constants_1.DIVERSITY_TAGS,
        ]);
        return { success: true, ingested: count };
    }
};
exports.StackExchangeController = StackExchangeController;
__decorate([
    (0, common_1.Post)('fetch'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], StackExchangeController.prototype, "fetchQuestions", null);
exports.StackExchangeController = StackExchangeController = __decorate([
    (0, common_1.Controller)('questions'),
    __metadata("design:paramtypes", [stackexchange_service_1.StackExchangeService])
], StackExchangeController);
//# sourceMappingURL=stackexchange.controller.js.map