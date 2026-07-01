"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StackExchangeModule = void 0;
const common_1 = require("@nestjs/common");
const stackexchange_service_1 = require("./stackexchange.service");
const stackexchange_controller_1 = require("./stackexchange.controller");
let StackExchangeModule = class StackExchangeModule {
};
exports.StackExchangeModule = StackExchangeModule;
exports.StackExchangeModule = StackExchangeModule = __decorate([
    (0, common_1.Module)({
        controllers: [stackexchange_controller_1.StackExchangeController],
        providers: [stackexchange_service_1.StackExchangeService],
        exports: [stackexchange_service_1.StackExchangeService],
    })
], StackExchangeModule);
//# sourceMappingURL=stackexchange.module.js.map