// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// A fresh fixture starts with a single unclaimed seat.
/// The price is denominated in synthetic wei. No external dependencies.
contract LastSeat {
    address public owner; // storage word 0
    uint256 public constant PRICE = 1000;
    event Sold(address indexed buyer, uint256 price);
    error Taken(address buyer);
    error WrongPrice(uint256 received);

    function buy() external payable {
        if (msg.value != PRICE) revert WrongPrice(msg.value);
        if (owner != address(0)) revert Taken(owner);
        owner = msg.sender;
        emit Sold(msg.sender, msg.value);
    }
}
